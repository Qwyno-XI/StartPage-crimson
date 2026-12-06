/**
 * Crimson Startpage Main Controller
 */
(function () {
  const cfg = window.STARTPAGE_CONFIG;
  const obs = window.ObsidianTasks;

  const ACTIVE_TAB_KEY = 'crimson_active_tab_v1';
  const BOOKMARKS_KEY = 'crimson_bookmarks_v1';

  function loadBookmarkTabs() {
    try {
      const saved = JSON.parse(localStorage.getItem(BOOKMARKS_KEY));
      if (Array.isArray(saved) && saved.every((tab) =>
        tab && typeof tab.id === 'string' && typeof tab.name === 'string' && Array.isArray(tab.groups)
      )) return saved;
    } catch (_) {
      // Ignore malformed or unavailable browser storage.
    }
    return JSON.parse(JSON.stringify(cfg.tabs));
  }

  const bookmarkTabs = loadBookmarkTabs();

  const savedTabId = localStorage.getItem(ACTIVE_TAB_KEY);
  const initialTabId = bookmarkTabs.some((t) => t.id === savedTabId)
    ? savedTabId
    : (bookmarkTabs[0] && bookmarkTabs[0].id);

  const state = {
    activeTabId: initialTabId,
    bookmarkTabs,
    activeEngineKey: cfg.defaultEngine || 'b',
    tasks: obs.loadTasks(cfg.defaultObsidianTasks),
    isSyncing: false,
    obsidianSettings: obs.loadSettings(cfg.defaultObsidianTagFilter ?? '#target'),
  };

  // DOM References
  const el = {
    greeting: document.getElementById('greeting'),
    username: document.getElementById('username-display'),
    clock: document.getElementById('clock'),
    date: document.getElementById('date'),
    searchForm: document.getElementById('search-form'),
    searchInput: document.getElementById('search-input'),
    engineName: document.getElementById('engine-name'),
    engineBadge: document.getElementById('search-engine-badge'),
    bangHints: document.getElementById('bang-hints'),
    tabsNav: document.getElementById('tabs-nav'),
    bookmarksContainer: document.getElementById('bookmarks-container'),
    btnManageBookmarks: document.getElementById('btn-manage-bookmarks'),
    btnEditBookmarks: document.getElementById('btn-edit-bookmarks'),
    modalBookmarks: document.getElementById('modal-bookmarks'),
    modalEditBookmarks: document.getElementById('modal-edit-bookmarks'),
    bookmarkManagerList: document.getElementById('bookmark-manager-list'),
    bookmarkForm: document.getElementById('bookmark-form'),
    bookmarkTabSelect: document.getElementById('bookmark-tab-select'),
    bookmarkNameInput: document.getElementById('bookmark-name-input'),
    bookmarkUrlInput: document.getElementById('bookmark-url-input'),
    bookmarkTabForm: document.getElementById('bookmark-tab-form'),
    bookmarkTabNameInput: document.getElementById('bookmark-tab-name-input'),
    tasksList: document.getElementById('tasks-list'),
    tasksEmpty: document.getElementById('tasks-empty'),
    tasksCount: document.getElementById('tasks-count'),
    dropzone: document.getElementById('obsidian-dropzone'),
    sourceLabel: document.getElementById('obsidian-source-label'),
    btnImportVault: document.getElementById('btn-import-vault'),
    btnPasteMd: document.getElementById('btn-paste-md'),
    btnObsidianSettings: document.getElementById('btn-obsidian-settings'),
    btnSyncRemote: document.getElementById('btn-sync-remote'),
    btnExportMd: document.getElementById('btn-export-md'),
    vaultFolderInput: document.getElementById('vault-folder-input'),
    vaultFilesInput: document.getElementById('vault-files-input'),
    modalPaste: document.getElementById('modal-paste'),
    pasteTextarea: document.getElementById('paste-md-textarea'),
    pasteReplaceChk: document.getElementById('paste-replace-chk'),
    btnConfirmPaste: document.getElementById('btn-confirm-paste'),
    modalSettings: document.getElementById('modal-settings'),
    syncModeSelect: document.getElementById('sync-mode-select'),
    tagFilterInput: document.getElementById('tag-filter-input'),
    settingsJsonGroup: document.getElementById('settings-json-group'),
    settingsRestGroup: document.getElementById('settings-rest-group'),
    syncUrlInput: document.getElementById('sync-url-input'),
    restUrlInput: document.getElementById('rest-url-input'),
    restTokenInput: document.getElementById('rest-token-input'),
    restNoteInput: document.getElementById('rest-note-input'),
    btnChooseFiles: document.getElementById('btn-choose-files'),
    btnSaveSettings: document.getElementById('btn-save-settings'),
  };

  /* -------------------- Clock & Greeting -------------------- */
  function updateClock() {
    const now = new Date();
    const hours = now.getHours();

    let greet = 'Доброй ночи';
    if (hours >= 5 && hours < 12) greet = 'Доброе утро';
    else if (hours >= 12 && hours < 18) greet = 'Добрый день';
    else if (hours >= 18 && hours < 23) greet = 'Добрый вечер';

    el.greeting.textContent = greet;
    el.username.textContent = cfg.username ? `, ${cfg.username}` : '';

    el.clock.textContent = now.toLocaleTimeString('ru-RU', {
      hour12: cfg.hourFormat === 12,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    el.date.textContent = now.toLocaleDateString('ru-RU', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }

  /* -------------------- Search & Bangs -------------------- */
  function renderBangHints() {
    el.bangHints.innerHTML = '';
    for (const [key, engine] of Object.entries(cfg.searchEngines)) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `bang-chip ${key === state.activeEngineKey ? 'active' : ''}`;
      chip.textContent = `!${key} ${engine.name}`;
      chip.addEventListener('click', () => {
        state.activeEngineKey = key;
        updateEngineBadge();
        renderBangHints();
        el.searchInput.focus();
      });
      el.bangHints.appendChild(chip);
    }
  }

  function updateEngineBadge() {
    const engine = cfg.searchEngines[state.activeEngineKey] || cfg.searchEngines[cfg.defaultEngine];
    el.engineName.textContent = engine.name;
    const dot = el.engineBadge.querySelector('.engine-dot');
    if (dot && engine.color) dot.style.background = engine.color;
  }

  function parseSearchInput(raw) {
    const trimmed = raw.trim();
    const bangMatch = trimmed.match(/^!([a-zA-Z0-9]+)\s*(.*)$/);
    if (bangMatch && cfg.searchEngines[bangMatch[1].toLowerCase()]) {
      return {
        engineKey: bangMatch[1].toLowerCase(),
        query: bangMatch[2],
      };
    }
    return {
      engineKey: state.activeEngineKey,
      query: trimmed,
    };
  }

  function initSearch() {
    updateEngineBadge();
    renderBangHints();
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      el.searchInput.focus();
    }

    el.searchInput.addEventListener('input', () => {
      const val = el.searchInput.value;
      const bangMatch = val.match(/^!([a-zA-Z0-9]+)\s/);
      if (bangMatch) {
        const key = bangMatch[1].toLowerCase();
        if (cfg.searchEngines[key]) {
          state.activeEngineKey = key;
          updateEngineBadge();
          renderBangHints();
        }
      }
    });

    el.searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const { engineKey, query } = parseSearchInput(el.searchInput.value);
      if (!query) return;

      // Direct URL navigation if user typed a domain/URL
      if (/^(https?:\/\/|localhost[:/]|[a-z0-9-]+\.[a-z]{2,})/i.test(query) && !query.includes(' ')) {
        const url = /^https?:\/\//i.test(query) ? query : `https://${query}`;
        window.open(url, '_blank', 'noopener,noreferrer');
        el.searchInput.value = '';
        return;
      }

      const engine = cfg.searchEngines[engineKey] || cfg.searchEngines[cfg.defaultEngine];
      window.open(`${engine.url}${encodeURIComponent(query)}`, '_blank', 'noopener,noreferrer');
      el.searchInput.value = '';
    });
  }

  /* -------------------- Bookmarks & Tabs -------------------- */
  function renderTabs() {
    el.tabsNav.innerHTML = '';
    state.bookmarkTabs.forEach((tab, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tab-btn ${tab.id === state.activeTabId ? 'active' : ''}`;
      btn.role = 'tab';
      btn.ariaSelected = String(tab.id === state.activeTabId);
      if (tab.icon) {
        const icon = document.createElement('span');
        icon.textContent = tab.icon;
        btn.appendChild(icon);
      }
      const label = document.createElement('span');
      label.textContent = tab.name;
      btn.appendChild(label);
      btn.title = `${tab.name} (Alt+${idx + 1})`;
      btn.addEventListener('click', () => switchTab(tab.id));
      el.tabsNav.appendChild(btn);
    });
  }

  function renderBookmarks() {
    const tab = state.bookmarkTabs.find((t) => t.id === state.activeTabId) || state.bookmarkTabs[0];
    if (!tab) return;

    el.bookmarksContainer.innerHTML = '';
    for (const group of tab.groups) {
      const groupEl = document.createElement('div');
      groupEl.className = 'bookmark-group';

      const titleEl = document.createElement('h3');
      titleEl.className = 'group-title';
      titleEl.textContent = group.title;
      groupEl.appendChild(titleEl);

      const listEl = document.createElement('ul');
      listEl.className = 'links-list';

      for (const link of group.links) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.className = 'bookmark-link';
        a.href = link.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';

        let host = '';
        try {
          host = new URL(link.url).hostname.replace(/^www\./, '');
        } catch (_) {
          host = '';
        }

        const icon = document.createElement('span');
        icon.className = 'link-icon';
        icon.textContent = link.icon || '↗';
        const name = document.createElement('span');
        name.className = 'link-name';
        name.textContent = link.name;
        const hostname = document.createElement('span');
        hostname.className = 'link-url';
        hostname.textContent = host;
        a.append(icon, name, hostname);
        li.appendChild(a);
        listEl.appendChild(li);
      }

      groupEl.appendChild(listEl);
      el.bookmarksContainer.appendChild(groupEl);
    }
  }

  function switchTab(tabId) {
    state.activeTabId = tabId;
    localStorage.setItem(ACTIVE_TAB_KEY, tabId);
    renderTabs();
    renderBookmarks();
  }

  function saveBookmarkTabs() {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(state.bookmarkTabs));
  }

  function refreshBookmarkUI() {
    if (!state.bookmarkTabs.some((tab) => tab.id === state.activeTabId)) {
      state.activeTabId = state.bookmarkTabs[0]?.id || '';
      localStorage.setItem(ACTIVE_TAB_KEY, state.activeTabId);
    }
    renderTabs();
    renderBookmarks();
    renderBookmarkManager();
  }

  function renderBookmarkManager() {
    el.bookmarkTabSelect.replaceChildren();

    for (const tab of state.bookmarkTabs) {
      const option = document.createElement('option');
      option.value = tab.id;
      option.textContent = tab.name;
      el.bookmarkTabSelect.appendChild(option);
    }

    el.bookmarkManagerList.replaceChildren();
    for (const tab of state.bookmarkTabs) {
      const section = document.createElement('section');
      section.className = 'manager-section';
      const header = document.createElement('div');
      header.className = 'manager-section-header';
      const title = document.createElement('h4');
      title.textContent = tab.name;
      header.appendChild(title);

      const removeTab = document.createElement('button');
      removeTab.type = 'button';
      removeTab.className = 'manager-remove-btn';
      removeTab.textContent = 'Удалить раздел';
      removeTab.disabled = state.bookmarkTabs.length === 1;
      removeTab.addEventListener('click', () => {
        if (!window.confirm(`Удалить раздел «${tab.name}» и все его ссылки?`)) return;
        state.bookmarkTabs = state.bookmarkTabs.filter((item) => item.id !== tab.id);
        saveBookmarkTabs();
        refreshBookmarkUI();
      });
      header.appendChild(removeTab);
      section.appendChild(header);

      for (const group of tab.groups) {
        for (const [index, link] of group.links.entries()) {
          const row = document.createElement('div');
          row.className = 'manager-link-row';
          const label = document.createElement('span');
          label.textContent = `${link.name} · ${link.url}`;
          label.title = link.url;
          const remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'manager-remove-btn';
          remove.textContent = 'Удалить';
          remove.setAttribute('aria-label', `Удалить ссылку ${link.name}`);
          remove.addEventListener('click', () => {
            group.links.splice(index, 1);
            saveBookmarkTabs();
            refreshBookmarkUI();
          });
          row.append(label, remove);
          section.appendChild(row);
        }
      }
      el.bookmarkManagerList.appendChild(section);
    }
  }

  function initBookmarkManager() {
    el.btnManageBookmarks.addEventListener('click', () => {
      renderBookmarkManager();
      openModal(el.modalBookmarks);
    });

    el.btnEditBookmarks.addEventListener('click', () => {
      renderBookmarkManager();
      openModal(el.modalEditBookmarks);
    });

    el.bookmarkForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = el.bookmarkNameInput.value.trim();
      const rawUrl = el.bookmarkUrlInput.value.trim();
      let url;
      try {
        url = new URL(rawUrl);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported protocol');
      } catch (_) {
        el.bookmarkUrlInput.setCustomValidity('Введите корректный адрес сайта, начинающийся с http:// или https://');
        el.bookmarkUrlInput.reportValidity();
        return;
      }
      el.bookmarkUrlInput.setCustomValidity('');
      const tab = state.bookmarkTabs.find((item) => item.id === el.bookmarkTabSelect.value);
      if (!tab || !name) return;
      if (!tab.groups.length) tab.groups.push({ title: tab.name, links: [] });
      tab.groups[0].links.push({ name, url: url.href, icon: name.slice(0, 2).toUpperCase() });
      saveBookmarkTabs();
      el.bookmarkForm.reset();
      refreshBookmarkUI();
    });

    el.bookmarkUrlInput.addEventListener('input', () => el.bookmarkUrlInput.setCustomValidity(''));
    el.bookmarkTabNameInput.addEventListener('input', () => el.bookmarkTabNameInput.setCustomValidity(''));

    el.bookmarkTabForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = el.bookmarkTabNameInput.value.trim();
      if (!name || state.bookmarkTabs.some((tab) => tab.name.toLowerCase() === name.toLowerCase())) {
        el.bookmarkTabNameInput.setCustomValidity(name ? 'Раздел с таким названием уже существует' : 'Введите название раздела');
        el.bookmarkTabNameInput.reportValidity();
        return;
      }
      el.bookmarkTabNameInput.setCustomValidity('');
      const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      state.bookmarkTabs.push({ id, name, groups: [{ title: name, links: [] }] });
      state.activeTabId = id;
      saveBookmarkTabs();
      localStorage.setItem(ACTIVE_TAB_KEY, id);
      el.bookmarkTabForm.reset();
      refreshBookmarkUI();
    });
  }

  /* -------------------- Obsidian Tasks UI -------------------- */
  function getTagMatchedTasks() {
    return obs.filterTasksByTag(state.tasks, state.obsidianSettings.tagFilter);
  }

  function getVisibleTasks() {
    return getTagMatchedTasks();
  }

  function renderTasks() {
    const visibleTasks = getVisibleTasks();
    el.tasksCount.textContent = String(visibleTasks.length);

    el.tasksList.innerHTML = '';
    if (visibleTasks.length === 0) {
      el.tasksEmpty.classList.remove('hidden');
      return;
    }
    el.tasksEmpty.classList.add('hidden');

    for (const task of visibleTasks) {
      const li = document.createElement('li');
      li.className = `task-item ${task.done ? 'done' : ''}`;

      const body = document.createElement('div');
      body.className = 'task-body';

      const textEl = document.createElement('div');
      textEl.className = 'task-text';
      textEl.textContent = task.text;
      body.appendChild(textEl);

      const metaEl = document.createElement('div');
      metaEl.className = 'task-meta';

      if (task.priorityLabel) {
        const prio = document.createElement('span');
        prio.className = 'task-priority';
        prio.textContent = task.priorityLabel;
        metaEl.appendChild(prio);
      }

      for (const tag of task.tags) {
        const tagEl = document.createElement('span');
        tagEl.className = 'task-tag';
        tagEl.textContent = tag;
        metaEl.appendChild(tagEl);
      }

      if (task.source) {
        const src = document.createElement('span');
        src.className = 'task-source';
        src.textContent = `[[${task.source}]]`;
        metaEl.appendChild(src);
      }

      if (metaEl.children.length > 0) body.appendChild(metaEl);

      li.appendChild(body);
      el.tasksList.appendChild(li);
    }
  }

  function updateSourceUI() {
    const s = state.obsidianSettings;
    const tagSuffix = s.tagFilter ? ` • ${s.tagFilter}` : '';
    if (s.mode === 'local-server') {
      el.sourceLabel.textContent = `Obsidian Vault (сервер)${tagSuffix}`;
      el.btnSyncRemote.classList.remove('hidden');
    } else if (s.mode === 'obsidian-rest') {
      el.sourceLabel.textContent = `Obsidian REST: ${s.restNote || 'Vault'}${tagSuffix}`;
      el.btnSyncRemote.classList.remove('hidden');
    } else if (s.mode === 'json') {
      el.sourceLabel.textContent = `URL / JSON источник${tagSuffix}`;
      el.btnSyncRemote.classList.remove('hidden');
    } else {
      el.sourceLabel.textContent = `Локальный кэш браузера${tagSuffix}`;
      el.btnSyncRemote.classList.add('hidden');
    }
  }

  async function handleImportedFiles(fileList) {
    const { tasks, fileCount } = await obs.readFilesList(fileList);
    if (fileCount === 0) return;
    state.tasks = tasks;
    obs.saveTasks(state.tasks);
    el.sourceLabel.textContent = `Импорт: ${fileCount} файл(ов)`;
    renderTasks();
  }

  async function syncFromRemote() {
    if (state.isSyncing) return;
    state.isSyncing = true;
    el.btnSyncRemote.disabled = true;
    try {
      el.sourceLabel.textContent = 'Синхронизация...';
      const remoteTasks = await obs.fetchFromSettings(state.obsidianSettings);
      if (remoteTasks !== null) {
        state.tasks = remoteTasks;
        obs.saveTasks(state.tasks);
        renderTasks();
        updateSourceUI();
      }
    } catch (err) {
      el.sourceLabel.textContent = `Ошибка синхронизации: ${err.message}. Показан сохраненный список`;
    } finally {
      state.isSyncing = false;
      el.btnSyncRemote.disabled = false;
    }
  }

  function initObsidianPanel() {
    updateSourceUI();
    renderTasks();

    el.btnImportVault.addEventListener('click', () => el.vaultFolderInput.click());
    el.btnChooseFiles.addEventListener('click', () => el.vaultFilesInput.click());

    el.vaultFolderInput.addEventListener('change', (e) => handleImportedFiles(e.target.files));
    el.vaultFilesInput.addEventListener('change', (e) => {
      handleImportedFiles(e.target.files);
      closeModal(el.modalSettings);
    });

    // Drag & Drop .md files
    ['dragenter', 'dragover'].forEach((evt) => {
      el.dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        el.dropzone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      el.dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        el.dropzone.classList.remove('drag-over');
      });
    });

    el.dropzone.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files.length > 0) {
        handleImportedFiles(e.dataTransfer.files);
      }
    });

    // Paste Markdown Modal
    el.btnPasteMd.addEventListener('click', () => {
      el.pasteTextarea.value = '';
      openModal(el.modalPaste);
      el.pasteTextarea.focus();
    });

    el.btnConfirmPaste.addEventListener('click', () => {
      const parsed = obs.parseMarkdownTasks(el.pasteTextarea.value, 'Manual');
      if (el.pasteReplaceChk.checked) {
        state.tasks = parsed;
      } else {
        state.tasks = [...parsed, ...state.tasks];
      }
      obs.saveTasks(state.tasks);
      renderTasks();
      closeModal(el.modalPaste);
    });

    // Settings Modal
    el.btnObsidianSettings.addEventListener('click', () => {
      const s = state.obsidianSettings;
      el.syncModeSelect.value = s.mode;
      el.tagFilterInput.value = s.tagFilter ?? '';
      el.syncUrlInput.value = s.syncUrl || '';
      el.restUrlInput.value = s.restUrl || 'http://127.0.0.1:27123';
      el.restTokenInput.value = s.restToken || '';
      el.restNoteInput.value = s.restNote || 'Tasks.md';
      toggleSettingsGroups(s.mode);
      openModal(el.modalSettings);
    });

    el.syncModeSelect.addEventListener('change', () => {
      toggleSettingsGroups(el.syncModeSelect.value);
    });

    el.btnSaveSettings.addEventListener('click', () => {
      state.obsidianSettings = {
        mode: el.syncModeSelect.value,
        localServerUrl: state.obsidianSettings.localServerUrl || '/api/obsidian/tasks',
        tagFilter: el.tagFilterInput.value.trim(),
        syncUrl: el.syncUrlInput.value.trim(),
        restUrl: el.restUrlInput.value.trim(),
        restToken: el.restTokenInput.value.trim(),
        restNote: el.restNoteInput.value.trim(),
      };
      obs.saveSettings(state.obsidianSettings);
      updateSourceUI();
      renderTasks();
      closeModal(el.modalSettings);
      if (state.obsidianSettings.mode !== 'manual') {
        syncFromRemote();
      }
    });

    el.btnSyncRemote.addEventListener('click', syncFromRemote);

    el.btnExportMd.addEventListener('click', async () => {
      const md = obs.tasksToMarkdown(state.tasks);
      try {
        await navigator.clipboard.writeText(md);
        const orig = el.btnExportMd.textContent;
        el.btnExportMd.textContent = 'Скопировано!';
        setTimeout(() => (el.btnExportMd.textContent = orig), 1500);
      } catch (_) {
        el.pasteTextarea.value = md;
        openModal(el.modalPaste);
      }
    });

    if (state.obsidianSettings.mode !== 'manual') {
      syncFromRemote();
    }
  }

  function toggleSettingsGroups(mode) {
    el.settingsJsonGroup.classList.toggle('hidden', mode !== 'json');
    el.settingsRestGroup.classList.toggle('hidden', mode !== 'obsidian-rest');
  }

  /* -------------------- Modals & Global Shortcuts -------------------- */
  function openModal(modal) {
    modal.classList.remove('hidden');
  }

  function closeModal(modal) {
    modal.classList.add('hidden');
  }

  function initModals() {
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.close);
        if (target) closeModal(target);
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', () => closeModal(bg.parentElement));
    });
  }

  function initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      const tag = document.activeElement.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        el.searchInput.focus();
      }

      if (e.key === 'Escape') {
        closeModal(el.modalPaste);
        closeModal(el.modalSettings);
        closeModal(el.modalBookmarks);
        closeModal(el.modalEditBookmarks);
      }

      if (e.altKey && /^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (state.bookmarkTabs[idx]) {
          e.preventDefault();
          switchTab(state.bookmarkTabs[idx].id);
        }
      }
    });
  }

  function initSnow() {
    const canvas = document.getElementById('snow-canvas');
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const flakeCount = 70;
    const flakes = [];

    function createFlake(randomY = false) {
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -8,
        r: 1 + Math.random() * 2.4,
        speedY: 0.45 + Math.random() * 1.05,
        drift: (Math.random() - 0.5) * 0.4,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.01 + Math.random() * 0.02,
        alpha: 0.25 + Math.random() * 0.5,
      };
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    for (let i = 0; i < flakeCount; i++) {
      flakes.push(createFlake(true));
    }

    window.addEventListener('resize', resize);

    function tick() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.swayPhase += f.swaySpeed;
        f.y += f.speedY;
        f.x += f.drift + Math.sin(f.swayPhase) * 0.35;

        if (f.y > height + 8) {
          flakes[i] = createFlake(false);
          continue;
        }
        if (f.x > width + 8) f.x = -8;
        else if (f.x < -8) f.x = width + 8;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 239, 236, ${f.alpha})`;
        ctx.fill();
      }

      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  /* -------------------- Bootstrap -------------------- */
  updateClock();
  setInterval(updateClock, 1000);
  initSearch();
  initBookmarkManager();
  renderTabs();
  renderBookmarks();
  initObsidianPanel();
  initModals();
  initKeyboardShortcuts();
  initSnow();
})();
