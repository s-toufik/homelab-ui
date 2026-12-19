import { Provider } from '@angular/core';
import { provideHomelabFeature } from '@shell/application/homelab-features';

export function providePlatformFeature(): Provider[] {
  return [
    provideHomelabFeature(() => ({
      id: 'platform',
      hue: 'slate',
      label: 'Platform',
      description: 'Open Argo CD, Grafana, OpenBao and Keycloak at their own addresses.',
      category: 'Platform',
      color: '#94a3b8',
      icon: [
        'M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1',
        'M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1',
      ],
      entry: { kind: 'page', path: '/platform' },
    })),
  ];
}
