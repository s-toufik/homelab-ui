import { Injectable, inject, signal } from '@angular/core';
import {
  changedFields,
  withChange,
  type PersonPreferences,
  type PreferencesChange,
} from '@shared/domain/person-preferences';
import { PreferencesApi } from '@shared/infrastructure/preferences-api';
import { PreferencesCache } from '@shared/infrastructure/preferences-cache';

@Injectable({ providedIn: 'root' })
export class PreferencesStore {
  private readonly api = inject(PreferencesApi);
  private readonly cache = inject(PreferencesCache);
  private readonly state = signal<PersonPreferences>(this.cache.read());

  readonly preferences = this.state.asReadonly();
  readonly error = signal<string | null>(null);

  async load(): Promise<void> {
    try {
      this.keep(await this.api.read());
      this.error.set(null);
    } catch {
      this.error.set("Couldn't load your preferences: showing the ones saved on this device.");
    }
  }

  change(change: PreferencesChange): void {
    const fields = changedFields(this.state(), change);
    if (Object.keys(fields).length === 0) return;
    this.keep(withChange(this.state(), fields));
    void this.save(fields);
  }

  private async save(fields: PreferencesChange): Promise<void> {
    try {
      await this.api.change(fields);
      this.error.set(null);
    } catch {
      this.error.set("Couldn't save your preferences: they apply on this device only for now.");
    }
  }

  private keep(preferences: PersonPreferences): void {
    this.state.set(preferences);
    this.cache.write(preferences);
  }
}
