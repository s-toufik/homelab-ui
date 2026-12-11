import type { FeatureIcon } from '@shell/domain/homelab-feature';
import type { CardSpec } from './card-catalog';

export interface CardAppearance {
  readonly color: string;
  readonly icon: FeatureIcon;
}

const COLORS: Readonly<Record<string, string>> = {
  green: '#22c55e',
  emerald: '#10b981',
  teal: '#14b8a6',
  blue: '#3b82f6',
  indigo: '#6366f1',
  violet: '#8b5cf6',
  rose: '#f43f5e',
  orange: '#f97316',
  amber: '#f59e0b',
  slate: '#64748b',
  gray: '#6b7280',
};

const ICONS: Readonly<Record<string, FeatureIcon>> = {
  trigger: ['M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z', 'M12 8v4l3 2'],
  http: [
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
    'M3 12h18',
    'M12 3c3 2.5 3 15.5 0 18c-3-2.5-3-15.5 0-18Z',
  ],
  code: ['M4 6 10 12 4 18', 'M12 18h8'],
  transform: ['M8 6 3 12l5 6', 'M16 6l5 6-5 6'],
  condition: ['M12 3 21 12 12 21 3 12Z', 'M12 8v5', 'M12 16h.01'],
  delay: ['M6 3h12', 'M6 21h12', 'M7 3c0 6 10 6 10 9s-10 3-10 9', 'M17 3c0 6-10 6-10 9s10 3 10 9'],
  agent: [
    'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z',
    'M8 12h.01',
    'M12 12h.01',
    'M16 12h.01',
  ],
  notification: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.94 1.94 0 0 0 3.4 0'],
  for_each: [
    'M17 2l4 4-4 4',
    'M3 11V9a3 3 0 0 1 3-3h15',
    'M7 22l-4-4 4-4',
    'M21 13v2a3 3 0 0 1-3 3H3',
  ],
  group: ['M4 8h12v12H4Z', 'M8 4h12v12'],
  output: ['M5 12h11', 'M13 6l6 6-6 6'],
};

const FALLBACK_COLOR = '#6b7280';
const FALLBACK_ICON: FeatureIcon = ['M4 4h16v16H4Z'];

export function cardAppearance(kind: string, spec: CardSpec | null): CardAppearance {
  return {
    color: (spec && COLORS[spec.color]) ?? FALLBACK_COLOR,
    icon: ICONS[kind] ?? FALLBACK_ICON,
  };
}
