import { SHELL_ICONS } from '@shell/domain/navigation';
import type { ShellApp } from '@shell/domain/shell-app';

export const PORTAL: ShellApp = {
  name: 'Homelab',
  portalUrl: null,
  pinned: [
    {
      id: 'center',
      label: 'Center',
      path: '/',
      icon: SHELL_ICONS.center,
      keywords: 'home sky globe constellations map of pages',
    },
    {
      id: 'today',
      label: 'Today',
      path: '/today',
      icon: SHELL_ICONS.today,
      keywords: 'The day at a glance',
    },
  ],
};
