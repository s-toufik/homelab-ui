import type { FeatureCategory, FeatureIcon, Hue } from './homelab-feature';

export type AppKind = 'page' | 'link';

export interface HomelabApp {
  readonly id: string;
  readonly label: string;
  readonly tagline: string;
  readonly hue: Hue;
  readonly icon: FeatureIcon;
  readonly path: string;
  readonly kind: AppKind;
  readonly category: FeatureCategory | null;
  readonly newTab?: boolean;
  readonly access?: string;
  readonly adminOnly?: boolean;
}
