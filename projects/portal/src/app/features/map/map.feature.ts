import { Provider } from '@angular/core';
import { provideHomelabFeature } from '@shell/application/homelab-features';

export function provideMapFeature(): Provider[] {
  return [
    provideHomelabFeature(() => ({
      id: 'map',
      hue: 'teal',
      label: 'Map',
      description: 'Every service, collector and database, and how they connect.',
      category: 'Platform',
      color: '#39c5bb',
      icon: [
        'M3.5 6.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
        'M15.5 6.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
        'M9.5 17.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
        'M8.4 7.6 10.8 15M15.6 7.6 13.2 15M8.5 6.5h7',
      ],
      entry: { kind: 'page', path: '/map' },
    })),
  ];
}
