/**
 * Obsidian Tasks Integration Module
 * Parses Obsidian-flavored Markdown tasks (- [ ] / - [x], due dates, priorities, #tags),
 * persists them in localStorage, and supports folder/file import, drag-and-drop,
 * clipboard paste, JSON/MD URL fetch, and Obsidian Local REST API.
 */
(function () {
  const STORAGE_TASKS_KEY = 'crimson_obsidian_tasks_v1';
  const STORAGE_SETTINGS_KEY = 'crimson_obsidian_settings_v1';

  const TASK_LINE_RE = /^\s*[-*]\s+\[([ xX])\]\s+(.+)$/;
  const DUE_DATE_RE = /(?:📅|🗓️|@due\(|due::\s*)(\d{4}-\d{2}-\d{2})\)?/;
  const TAG_RE = /(^|\s)(#[\p{L}\p{N}_/-]+)/gu;

  const PRIORITY_MAP = {
    '⏫': { level: 'highest', label: '!!', weight: 3 },
    '🔼': { level: 'high', label: '!', weight: 2 },
    '🔽': { level: 'low', label: '-', weight: 0 },
  };

  const EXCLUDED_DIR_RE = /(^|\/)(\.obsidian|\.git|\.trash|99 Система|90 Архив)(\/|$)/i;
  const DAILY_DIR_RE = /(^|\/)01 Дневник(\/|$)/;

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /**
   * Filters vault file paths: excludes system/archive folders and all but today's daily note.
   */
  function shouldIncludeNotePath(relativePath, todayISO = getTodayISO()) {
    const normalized = String(relativePath || '')
      .replace(/\\/g, '/')
      .replace(/^\/+/, '');
    if (!normalized) return false;
    if (!/\.(md|txt)$/i.test(normalized)) return false;
    if (EXCLUDED_DIR_RE.test(normalized)) return false;

    if (DAILY_DIR_RE.test(normalized)) {
      const filename = normalized.split('/').pop() || '';
      const basename = filename.replace(/\.(md|txt)$/i, '');
      if (basename !== todayISO) {
        return false;
      }
    }

    return true;
  }

  function parseMarkdownTasks(markdown, source = 'Note') {
    const lines = String(markdown || '').split(/\r?\n/);
    const tasks = [];

    for (const line of lines) {
      const match = line.match(TASK_LINE_RE);
      if (!match) continue;

      const done = match[1].toLowerCase() === 'x';
      let body = match[2].trim();

      let priority = { level: 'normal', label: '', weight: 1 };
      for (const [emoji, info] of Object.entries(PRIORITY_MAP)) {
        if (body.includes(emoji)) {
          priority = info;
          body = body.replaceAll(emoji, '').trim();
          break;
        }
      }

      body = body.replace(DUE_DATE_RE, '').trim();

      const tags = [];
      body = body
        .replace(TAG_RE, (_, space, tag) => {
          tags.push(tag);
          return space;
        })
        .replace(/\s{2,}/g, ' ')
        .trim();

      if (!body) continue;

      tasks.push({
        id: `${source}-${tasks.length}-${Math.random().toString(36).slice(2, 7)}`,
        done,
        text: body,
        priority: priority.level,
        priorityLabel: priority.label,
        priorityWeight: priority.weight,
        tags,
        source,
      });
    }

    return tasks;
  }

  function tasksToMarkdown(tasks) {
    return tasks
      .map((t) => {
        const box = t.done ? '[x]' : '[ ]';
        const prio = t.priorityLabel ? ` ${t.priorityLabel}` : '';
        const tags = t.tags.length ? ` ${t.tags.join(' ')}` : '';
        return `- ${box} ${t.text}${prio}${tags}`;
      })
      .join('\n');
  }

  function normalizeTagFilters(tagFilter) {
    if (!tagFilter) return [];
    return String(tagFilter)
      .split(/[\s,]+/)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
  }

  /**
   * Filters tasks to those containing at least one tag matching tagFilter (supports subtags).
   */
  function filterTasksByTag(tasks, tagFilter) {
    const requiredTags = normalizeTagFilters(tagFilter);
    if (requiredTags.length === 0) return tasks;

    return tasks.filter((task) => {
      if (!Array.isArray(task.tags) || task.tags.length === 0) return false;
      return task.tags.some((tag) => {
        const lower = String(tag).toLowerCase();
        return requiredTags.some((req) => lower === req || lower.startsWith(`${req}/`));
      });
    });
  }

  function loadSettings(defaultTagFilter = '#target') {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const isLocalhost = /^(localhost|127(?:\.\d{1,3}){3}|\[::1\]|::1)$/i.test(hostname);
    const fallback = {
      mode: isLocalhost ? 'local-server' : 'manual',
      localServerUrl: '/api/obsidian/tasks',
      syncUrl: '',
      restUrl: 'http://127.0.0.1:27123',
      restToken: '',
      restNote: 'Tasks.md',
      tagFilter: defaultTagFilter,
    };
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const savedMode = !isLocalhost && parsed.mode === 'local-server'
            ? 'manual'
            : (parsed.mode || fallback.mode);
          return {
            ...fallback,
            ...parsed,
            mode: savedMode,
            tagFilter: typeof parsed.tagFilter === 'string' ? parsed.tagFilter : defaultTagFilter,
          };
        }
      }
    } catch (_) {
      // ignore malformed storage
    }
    return fallback;
  }

  function saveSettings(settings) {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  }

  function loadTasks(defaultLines) {
    try {
      const raw = localStorage.getItem(STORAGE_TASKS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {
      // ignore malformed storage
    }
    if (Array.isArray(defaultLines) && defaultLines.length > 0) {
      return parseMarkdownTasks(defaultLines.join('\n'), 'Demo');
    }
    return [];
  }

  function saveTasks(tasks) {
    localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks));
  }

  async function readFilesList(fileList) {
    const todayISO = getTodayISO();
    const mdFiles = Array.from(fileList).filter((f) =>
      shouldIncludeNotePath(f.webkitRelativePath || f.name, todayISO)
    );

    const allTasks = [];
    for (const file of mdFiles) {
      const content = await file.text();
      const sourceName = file.name.replace(/\.(md|txt)$/i, '');
      allTasks.push(...parseMarkdownTasks(content, sourceName));
    }
    return { tasks: allTasks, fileCount: mdFiles.length };
  }

  async function fetchFromSettings(settings) {
    if (settings.mode === 'local-server') {
      const endpoint = settings.localServerUrl || '/api/obsidian/tasks';
      const res = await fetch(endpoint, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`Server ${res.status}`);
      const data = await res.json();
      if (!data || !Array.isArray(data.notes)) {
        throw new Error('Некорректный ответ локального сервера');
      }
      const notes = data.notes;
      const allTasks = [];
      for (const note of notes) {
        allTasks.push(...parseMarkdownTasks(note.content, note.source || 'Note'));
      }
      return allTasks;
    }

    if (settings.mode === 'json' && settings.syncUrl) {
      const res = await fetch(settings.syncUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (settings.syncUrl.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(text);
        return Array.isArray(parsed) ? parsed : [];
      }
      return parseMarkdownTasks(text, 'Remote');
    }

    if (settings.mode === 'obsidian-rest' && settings.restUrl && settings.restNote) {
      const base = settings.restUrl.replace(/\/+$/, '');
      const note = settings.restNote.replace(/^\/+/, '');
      const res = await fetch(`${base}/vault/${encodeURI(note)}`, {
        headers: settings.restToken ? { Authorization: `Bearer ${settings.restToken}` } : {},
      });
      if (!res.ok) throw new Error(`REST API ${res.status}`);
      const md = await res.text();
      return parseMarkdownTasks(md, note.replace(/\.md$/i, ''));
    }

    return null;
  }

  window.ObsidianTasks = {
    getTodayISO,
    shouldIncludeNotePath,
    parseMarkdownTasks,
    tasksToMarkdown,
    filterTasksByTag,
    loadSettings,
    saveSettings,
    loadTasks,
    saveTasks,
    readFilesList,
    fetchFromSettings,
  };
})();
