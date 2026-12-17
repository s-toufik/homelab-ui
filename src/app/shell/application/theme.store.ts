import {
  DestroyRef,
  Injectable,
  InjectionToken,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { PreferencesStore } from '@shared/application/preferences.store';
import {
  DEFAULT_THEME_PREFERENCES,
  isThemeChoice,
  resolveTheme,
  themeOption,
  type ThemeChoice,
  type ThemeId,
} from '../domain/theme-preferences';

export const COLOR_SCHEME_QUERY = new InjectionToken<MediaQueryList | null>('COLOR_SCHEME_QUERY', {
  factory: () => globalThis.matchMedia?.('(prefers-color-scheme: dark)') ?? null,
});

@Injectable({ providedIn: 'root' })
export class ThemeStore {
  private readonly preferences = inject(PreferencesStore);
  private readonly query = inject(COLOR_SCHEME_QUERY);

  readonly choice = computed<ThemeChoice>(() => {
    const theme = this.preferences.preferences().theme;
    return isThemeChoice(theme) ? theme : DEFAULT_THEME_PREFERENCES.theme;
  });
  readonly prefersDark = signal(this.query?.matches ?? false);
  readonly active = computed<ThemeId>(() => resolveTheme(this.choice(), this.prefersDark()));

  constructor() {
    const onChange = (event: MediaQueryListEvent) => this.prefersDark.set(event.matches);
    this.query?.addEventListener?.('change', onChange);
    inject(DestroyRef).onDestroy(() => this.query?.removeEventListener?.('change', onChange));

    effect(() => {
      const root = globalThis.document?.documentElement;
      root?.setAttribute('data-theme', this.choice());
      globalThis.document
        ?.querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', themeOption(this.active()).surface);
    });
  }

  choose(choice: ThemeChoice): void {
    this.preferences.change({ theme: choice });
  }
}
