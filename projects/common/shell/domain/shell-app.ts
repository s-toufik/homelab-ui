import type { FeatureIcon } from './homelab-feature';

export interface ShellPage {
  readonly id: string;
  readonly label: string;
  readonly path: string;
  readonly icon: FeatureIcon;
  readonly keywords: string;
  readonly adminOnly?: boolean;
}

export interface ShellApp {
  readonly name: string;
  readonly pinned: readonly ShellPage[];
  readonly portalUrl: string | null;
}

export const PORTAL_APP: ShellApp = { name: 'Homelab', pinned: [], portalUrl: null };

export function pageTitle(app: ShellApp, path: string): string | null {
  const page = app.pinned.find((pinned) =>
    pinned.path === '/' ? path === '/' : path === pinned.path || path.startsWith(`${pinned.path}/`),
  );
  return page?.label ?? null;
}
