/**
 * Crimson Startpage Configuration
 * Настройте имя, поисковики с префиксами и вкладки закладок под себя.
 */
window.STARTPAGE_CONFIG = {
  // Имя пользователя для приветствия (оставьте пустым, если не нужно)
  username: '',

  // Формат часов: 24 или 12
  hourFormat: 24,

  // Поисковая система по умолчанию (ключ из searchEngines)
  defaultEngine: 'b',

  // Поисковики с префиксами (bangs): введите "!yt запрос" и нажмите Enter
  searchEngines: {
    b: {
      name: 'Brave',
      url: 'https://search.brave.com/search?q=',
      color: '#dc2626',
    },
    gh: {
      name: 'GitHub',
      url: 'https://github.com/search?q=',
      color: '#ef4444',
    },
    yt: {
      name: 'YouTube',
      url: 'https://www.youtube.com/results?search_query=',
      color: '#b91c1c',
    },
    px: {
      name: 'Perplexity',
      url: 'https://www.perplexity.ai/search?q=',
      color: '#f87171',
    },
  },

  // Вкладки с категориями закладок (как в Tartarus / Dawn)
  tabs: [
    {
      id: 'ai',
      name: 'AI',
      groups: [
        {
          title: 'AI',
          links: [
            { name: 'ChatGPT', url: 'https://chatgpt.com/', icon: 'CG' },
            { name: 'Gemini', url: 'https://gemini.google.com/app', icon: 'GM' },
            { name: 'Perplexity', url: 'https://www.perplexity.ai/', icon: 'PX' },
          ],
        },
      ],
    },
    {
      id: 'social',
      name: 'Social',
      groups: [
        {
          title: 'Social',
          links: [
            { name: 'Reddit', url: 'https://www.reddit.com/', icon: 'R' },
            { name: 'YouTube', url: 'https://www.youtube.com/', icon: 'YT' },
            { name: 'Telegram', url: 'https://web.telegram.org/', icon: 'TG' },
            { name: 'Discord', url: 'https://discord.com/app', icon: 'DC' },
          ],
        },
      ],
    },
    {
      id: 'other',
      name: 'Other',
      groups: [
        {
          title: 'Other',
          links: [
            { name: 'Wikipedia', url: 'https://www.wikipedia.org/', icon: 'W' },
            { name: 'Lichess', url: 'https://lichess.org/', icon: 'LC' },
            { name: 'Pinterest', url: 'https://www.pinterest.com/', icon: 'P' },
            { name: 'GitHub', url: 'https://github.com/', icon: 'GH' },
          ],
        },
      ],
    },
  ],

  // Фильтр тегов Obsidian по умолчанию (оставьте пустым, чтобы показывать все задачи)
  defaultObsidianTagFilter: '#target',

  // Демо-задачи Obsidian (показываются только при самом первом открытии, если нет сохранённых)
  defaultObsidianTasks: [
    '- [ ] Настроить стартовую страницу в Firefox #firefox',
    '- [ ] Импортировать заметки из Obsidian Vault через Импорт #obsidian',
    '- [x] Выбрать тему Crimson #design',
  ],
};
