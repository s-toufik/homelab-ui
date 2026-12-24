import type { ShellApp } from '@shell/domain/shell-app';

export const KITCHEN: ShellApp = {
  name: 'Kitchen',
  portalUrl: '/',
  pinned: [
    {
      id: 'atelier',
      label: 'Atelier',
      path: '/',
      icon: [
        'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2',
        'M7 2v20',
        'M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7',
      ],
      keywords: 'recipe portions macros formulate',
    },
    {
      id: 'recipes',
      label: 'Recipes',
      path: '/recipes',
      icon: ['M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z', 'M9 8h6M9 12h6'],
      keywords: 'book list all',
    },
    {
      id: 'ingredients',
      label: 'Ingredients',
      path: '/ingredients',
      icon: ['M12 3c4 3 6 6.5 6 10a6 6 0 0 1-12 0c0-3.5 2-7 6-10Z'],
      keywords: 'catalog nutrition macros',
    },
  ],
};
