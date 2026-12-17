import { Injectable, InjectionToken, inject } from '@angular/core';
import {
  NO_PREFERENCES,
  preferencesOf,
  type PersonPreferences,
} from '@shared/domain/person-preferences';

export const PREFERENCES_CACHE_KEY = 'homelab-ui.preferences';

export const BROWSER_STORAGE = new InjectionToken<Storage | null>('BROWSER_STORAGE', {
  factory: () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  },
});

@Injectable({ providedIn: 'root' })
export class PreferencesCache {
  private readonly storage = inject(BROWSER_STORAGE);

  read(): PersonPreferences {
    try {
      return preferencesOf(JSON.parse(this.storage?.getItem(PREFERENCES_CACHE_KEY) ?? 'null'));
    } catch {
      return NO_PREFERENCES;
    }
  }

  write(preferences: PersonPreferences): void {
    try {
      this.storage?.setItem(PREFERENCES_CACHE_KEY, JSON.stringify(preferences));
    } catch {
      return;
    }
  }
}
