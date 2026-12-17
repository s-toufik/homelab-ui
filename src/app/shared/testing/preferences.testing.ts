import type { Provider } from '@angular/core';
import {
  NO_PREFERENCES,
  type PersonPreferences,
  type PreferencesChange,
} from '@shared/domain/person-preferences';
import { PreferencesApi } from '@shared/infrastructure/preferences-api';
import { BROWSER_STORAGE, PREFERENCES_CACHE_KEY } from '@shared/infrastructure/preferences-cache';

export function memoryStorage(entries: Record<string, string> = {}): Storage {
  const values = new Map(Object.entries(entries));
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => void values.delete(key),
    setItem: (key, value) => void values.set(key, String(value)),
  };
}

export class FakePreferencesApi {
  readonly changes: PreferencesChange[] = [];
  failing = false;

  constructor(public saved: PersonPreferences = NO_PREFERENCES) {}

  async read(): Promise<PersonPreferences> {
    if (this.failing) throw new Error('portal down');
    return this.saved;
  }

  async change(change: PreferencesChange): Promise<void> {
    if (this.failing) throw new Error('portal down');
    this.changes.push(change);
    this.saved = { ...this.saved, ...change };
  }
}

export interface PreferencesFixture {
  readonly api: FakePreferencesApi;
  readonly storage: Storage;
  readonly providers: Provider[];
}

export function preferencesFixture(cached: PreferencesChange = {}): PreferencesFixture {
  const api = new FakePreferencesApi();
  const storage = memoryStorage({
    [PREFERENCES_CACHE_KEY]: JSON.stringify({ ...NO_PREFERENCES, ...cached }),
  });
  return {
    api,
    storage,
    providers: [
      { provide: PreferencesApi, useValue: api },
      { provide: BROWSER_STORAGE, useValue: storage },
    ],
  };
}

export function cachedPreferences(storage: Storage): PersonPreferences {
  return JSON.parse(storage.getItem(PREFERENCES_CACHE_KEY) ?? 'null') as PersonPreferences;
}
