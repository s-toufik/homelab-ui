import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { OidcSession } from '@shared/infrastructure/oidc-session';
import { AccessStore } from '../application/access.store';
import { AppsStore } from '../application/apps.store';
import { CommandPaletteStore } from '../application/commands';
import { LayoutStore } from '../application/layout.store';
import { NavigationStore } from '../application/navigation.store';
import { SHELL_APP } from '../application/shell-app';
import { SHELL_ICONS } from '../domain/navigation';
import { FeatureIcon } from '../feature-icon/feature-icon';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, FeatureIcon],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
  host: { '[class.sidebar--pinned]': 'ui.sidebar.pinned()' },
})
export class Sidebar {
  protected readonly ui = inject(LayoutStore);
  protected readonly nav = inject(NavigationStore);
  protected readonly session = inject(OidcSession);
  protected readonly palette = inject(CommandPaletteStore);
  protected readonly app = inject(SHELL_APP);
  private readonly access = inject(AccessStore);
  protected readonly icons = SHELL_ICONS;
  protected readonly pinned = computed(() =>
    this.app.pinned.filter((page) => !page.adminOnly || this.access.isAdmin()),
  );
  protected readonly menuOpen = signal(false);
  protected readonly name = computed(() => this.session.user()?.username ?? 'You');
  protected readonly rail = computed(() => !this.ui.sidebar.pinned() && !this.ui.sidebar.peeking());

  constructor() {
    void inject(AppsStore).load();
  }

  @HostListener('document:keydown', ['$event'])
  protected onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable))
      return;
    if (event.key === '[' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      this.ui.toggleSidebar();
    }
  }
}
