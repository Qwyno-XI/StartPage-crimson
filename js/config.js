/**
 * Crimson Startpage Configuration
 * Настройте имя, поисковики с префиксами и вкладки закладок под себя.
 */
window.STARTPAGE_CONFIG = {
  // Имя пользователя для приветствия (оставьте пустым, если не нужно)
  username: 'qwyno',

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
            { name: 'AIPrimeTech', url: 'https://aiprimetech.io/dashboard', icon: 'AP' },
            { name: 'KeyVault24', url: 'https://app.keyvault24.com/check', icon: 'KV' },
            { name: 'ChatGPT', url: 'https://chatgpt.com/', icon: 'CG' },
            { name: 'Gemini', url: 'https://gemini.google.com/app', icon: 'GM' },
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
            { name: 'Proton Mail', url: 'https://mail.proton.me/u/3/inbox#category=primary', icon: 'PM' },
            { name: 'Gmail', url: 'https://mail.google.com/mail/u/0/#inbox', icon: 'GM' },
            { name: 'Telegram', url: 'https://web.telegram.org/a/', icon: 'TG' },
            { name: 'Discord', url: 'https://discord.com/channels/@me', icon: 'DC' },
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
            { name: 'Yandex Music', url: 'https://music.yandex.com/', icon: 'YM' },
            { name: 'Lichess', url: 'https://lichess.org/', icon: 'LC' },
            { name: 'Wallhaven', url: 'https://wallhaven.cc/toplist?page=4', icon: 'WH' },
            { name: 'Pinterest', url: 'https://ru.pinterest.com/', icon: 'PN' },
            { name: 'Syncthing', url: 'http://127.0.0.1:8384/', icon: 'ST' },
            { name: 'Plati.Market', url: 'https://plati.market/', icon: 'PL' },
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
