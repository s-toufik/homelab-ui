import { Component, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { ScrollLockDirective } from '@shared/ui/scroll-lock/scroll-lock.directive';
import { filter, map } from 'rxjs';
import { LayoutStore } from '../application/layout.store';
import { PageChromeStore } from '../application/page-chrome.store';
import { ThemeStore } from '../application/theme.store';
import { CommandPalette } from '../command-palette/command-palette';
import { Drawer } from '../drawer/drawer';
import { PagePanel } from '../page-panel/page-panel';
import { PhoneBar } from '../phone-bar/phone-bar';
import { SessionExpired } from '../session-expired/session-expired';
import { Sidebar } from '../sidebar/sidebar';

@Component({
  selector: 'app-layout',
  imports: [
    RouterOutlet,
    Sidebar,
    Drawer,
    PhoneBar,
    CommandPalette,
    PagePanel,
    SessionExpired,
    ScrollLockDirective,
  ],
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
})
export class Layout {
  protected readonly ui = inject(LayoutStore);
  protected readonly chrome = inject(PageChromeStore);
  private readonly theme = inject(ThemeStore);
  private readonly router = inject(Router);

  private readonly path = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url.split(/[?#]/)[0]),
    ),
    { initialValue: this.router.url.split(/[?#]/)[0] },
  );

  private touch: { x: number; y: number } | null = null;

  constructor() {
    effect(() => {
      this.path();
      this.ui.drawerOpen.set(false);
      if ((globalThis.innerWidth ?? 1440) < 768) this.ui.panel.setPinned(false, false);
    });
  }

  protected touchStart(event: TouchEvent): void {
    const point = event.touches[0];
    this.touch = point ? { x: point.clientX, y: point.clientY } : null;
  }

  protected touchEnd(event: TouchEvent): void {
    const start = this.touch;
    const point = event.changedTouches[0];
    this.touch = null;
    if (!start || !point || globalThis.innerWidth >= 768) return;
    const dx = point.clientX - start.x;
    const dy = Math.abs(point.clientY - start.y);
    if (dy > 60 || Math.abs(dx) < 70) return;
    if (dx > 0 && start.x < 28 && !this.ui.drawerOpen()) this.ui.drawerOpen.set(true);
    if (dx < 0 && this.ui.drawerOpen()) this.ui.drawerOpen.set(false);
  }
}
