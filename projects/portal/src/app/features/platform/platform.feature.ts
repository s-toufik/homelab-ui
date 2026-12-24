import { Provider, computed, inject } from '@angular/core';
import { provideAppSource } from '@shell/application/app-sources';
import { provideHomelabFeature } from '@shell/application/homelab-features';
import { PlatformLinksStore } from './application/platform-links.store';
import { APPS_GROUP, opensHere } from './domain/platform-link';

const APP_ICON = ['M4 4h16v16H4z', 'M4 9h16', 'M8 6.5h.01M11 6.5h.01'];

export function providePlatformFeature(): Provider[] {
  return [
    provideHomelabFeature(() => ({
      id: 'platform',
      hue: 'slate',
      label: 'Platform',
      description: 'Every homelab UI at its own address, with its issues on GitHub.',
      category: 'Platform',
      color: '#94a3b8',
      icon: [
        'M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1',
        'M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1',
      ],
      entry: { kind: 'page', path: '/platform' },
    })),
    provideAppSource(() => {
      const store = inject(PlatformLinksStore);
      return {
        apps: computed(() =>
          (store.groups().find(({ group }) => group === APPS_GROUP)?.links ?? []).map((link) => ({
            id: `link-${link.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
            label: link.label,
            tagline: link.description,
            hue: 'indigo' as const,
            icon: APP_ICON,
            path: link.url,
            kind: 'link' as const,
            category: 'Apps' as const,
            newTab: !opensHere(link, globalThis.location.origin),
          })),
        ),
        load: () => store.load(),
      };
    }),
  ];
}
