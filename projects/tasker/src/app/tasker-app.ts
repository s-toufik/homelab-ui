import type { ShellApp } from '@shell/domain/shell-app';

export const TASKER: ShellApp = {
  name: 'Tasker',
  portalUrl: '/',
  pinned: [
    {
      id: 'editor',
      label: 'Editor',
      path: '/',
      icon: ['M8 6 3 12l5 6', 'M16 6l5 6-5 6'],
      keywords: 'canvas cards workflow build',
    },
    {
      id: 'workflows',
      label: 'Workflows',
      path: '/workflows',
      icon: ['M4 6h16M4 12h16M4 18h10'],
      keywords: 'saved schedule next run',
    },
    {
      id: 'events',
      label: 'Events',
      path: '/events',
      icon: ['M12 7v5l3 2', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z'],
      keywords: 'runs notifications history',
    },
    {
      id: 'admin',
      label: 'Admin',
      path: '/admin',
      icon: ['M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z'],
      keywords: 'owners pause archive cancel',
      adminOnly: true,
    },
  ],
};
