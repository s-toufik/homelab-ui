import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { OidcSession } from '@shared/infrastructure/oidc-session';
import { AccessStore } from '../application/access.store';
import { CommandPaletteStore } from '../application/commands';
import { LayoutStore } from '../application/layout.store';
import { NavigationStore } from '../application/navigation.store';
import { SHELL_APP } from '../application/shell-app';
import { SHELL_ICONS } from '../domain/navigation';
import { FeatureIcon } from '../feature-icon/feature-icon';

@Component({
  selector: 'app-drawer',
  imports: [RouterLink, RouterLinkActive, FeatureIcon],
  templateUrl: './drawer.html',
  styleUrl: './drawer.scss',
})
export class Drawer {
  protected readonly ui = inject(LayoutStore);
  protected readonly nav = inject(NavigationStore);
  protected readonly session = inject(OidcSession);
  protected readonly app = inject(SHELL_APP);
  private readonly access = inject(AccessStore);
  private readonly palette = inject(CommandPaletteStore);
  protected readonly icons = SHELL_ICONS;
  protected readonly pinned = computed(() =>
    this.app.pinned.filter((page) => !page.adminOnly || this.access.isAdmin()),
  );
  protected readonly name = computed(() => this.session.user()?.username ?? 'You');

  protected search(): void {
    this.ui.drawerOpen.set(false);
    this.palette.open();
  }

  protected close(): void {
    this.ui.drawerOpen.set(false);
  }
}
