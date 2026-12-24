import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { CommandPaletteStore } from '../application/commands';
import { HOMELAB_FEATURES } from '../application/homelab-features';
import { LayoutStore } from '../application/layout.store';
import { PageChromeStore } from '../application/page-chrome.store';
import { SHELL_APP } from '../application/shell-app';
import { pageTitle } from '../domain/shell-app';

@Component({
  selector: 'app-phone-bar',
  template: `
    <header class="bar">
      <button
        type="button"
        class="bar__button"
        aria-label="Open the menu"
        (click)="ui.drawerOpen.set(true)"
      >
        <svg
          viewBox="0 0 24 24"
          width="21"
          height="21"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M4 8h16M4 16h11" />
        </svg>
      </button>
      @if (chrome.titleMenu(); as openMenu) {
        <button type="button" class="bar__title bar__title--menu" (click)="openMenu()">
          <span>{{ title() }}</span>
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      } @else {
        <span class="bar__title">{{ title() }}</span>
      }
      <span class="bar__end">
        <ng-content />
        <button type="button" class="bar__button" aria-label="Search" (click)="palette.open()">
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z" />
            <path d="M20 20l-4-4" />
          </svg>
        </button>
      </span>
    </header>
  `,
  styles: `
    :host {
      display: block;
      position: sticky;
      top: 0;
      z-index: 6;
    }
    .bar {
      display: grid;
      grid-template-columns: 5.25rem 1fr 5.25rem;
      align-items: center;
      gap: 0.25rem;
      height: calc(2.9rem + var(--safe-top));
      padding: var(--safe-top) 0.35rem 0;
      background: color-mix(in srgb, var(--surface) 88%, transparent);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: var(--border-width) solid var(--border);
    }
    .bar__button {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 2.5rem;
      height: 2.5rem;
      border: 0;
      border-radius: 0.6rem;
      background: transparent;
      color: var(--text);
      cursor: pointer;
    }
    .bar__title {
      overflow: hidden;
      font-size: 0.95rem;
      font-weight: 600;
      text-align: center;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .bar__title--menu {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.3rem;
      justify-self: center;
      max-width: 100%;
      min-height: 2.25rem;
      padding: 0 0.8rem;
      border: 0;
      border-radius: 999px;
      background: transparent;
      color: var(--text);
      font: inherit;
      font-size: 0.95rem;
      font-weight: 600;
      cursor: pointer;

      span {
        overflow: hidden;
        text-overflow: ellipsis;
      }

      svg {
        flex-shrink: 0;
        color: var(--text-muted);
      }

      &:active {
        background: var(--surface-hover);
      }
    }
    .bar__end {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      min-width: 2.5rem;
    }
    @media (min-width: 768px) {
      :host {
        display: none;
      }
    }
  `,
})
export class PhoneBar {
  protected readonly ui = inject(LayoutStore);
  protected readonly palette = inject(CommandPaletteStore);
  protected readonly chrome = inject(PageChromeStore);
  private readonly router = inject(Router);
  private readonly features = inject(HOMELAB_FEATURES, { optional: true }) ?? [];
  private readonly app = inject(SHELL_APP);

  private readonly path = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url.split(/[?#]/)[0]),
    ),
    { initialValue: this.router.url.split(/[?#]/)[0] },
  );

  protected readonly title = computed(() => {
    const own = this.chrome.title();
    if (own) return own;
    const path = this.path();
    if (path === '/appearance') return 'Appearance';
    const segment = path.split('/')[1] ?? '';
    return (
      pageTitle(this.app, path) ??
      this.features.find((f) => f.entry.path === `/${segment}`)?.label ??
      this.app.name
    );
  });
}
