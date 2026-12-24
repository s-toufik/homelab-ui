import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { PaneState } from '@shared/ui/side-pane/pane-state';

export const LAYOUT_STORAGE = new InjectionToken<Storage | null>('LAYOUT_STORAGE', {
  factory: () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  },
});

export const SIDEBAR_KEY = 'homelab-ui.sidebar';
export const PAGE_PANEL_KEY = 'homelab-ui.page-panel';

@Injectable({ providedIn: 'root' })
export class LayoutStore {
  private readonly storage = inject(LAYOUT_STORAGE);

  readonly sidebar = new PaneState({
    key: SIDEBAR_KEY,
    width: 240,
    min: 200,
    max: 360,
    pinned: true,
    storage: this.storage,
  });
  readonly sidebarCollapsed = computed(() => !this.sidebar.pinned());

  readonly panel = new PaneState({
    key: PAGE_PANEL_KEY,
    width: 300,
    min: 240,
    max: 520,
    pinned: false,
    storage: this.storage,
  });
  readonly panelPinned = this.panel.pinned;
  readonly panelOpen = this.panel.open;

  readonly drawerOpen = signal(false);

  toggleSidebar(): void {
    this.sidebar.togglePin();
  }

  togglePanel(): void {
    this.panel.togglePin();
  }

  closePanel(): void {
    this.panel.setPinned(false);
  }

  hoverPanel(hovering: boolean): void {
    this.panel.hover(hovering);
  }
}
