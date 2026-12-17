import { Injectable, computed, inject } from '@angular/core';
import { PreferencesStore } from '@shared/application/preferences.store';
import {
  DEFAULT_CAST_CHOICE,
  isCastChoice,
  resolveCast,
  type CastChoice,
  type CastId,
} from '../domain/agent-cast';
import { ThemeStore } from './theme.store';

@Injectable({ providedIn: 'root' })
export class CastStore {
  private readonly preferences = inject(PreferencesStore);
  private readonly theme = inject(ThemeStore);

  readonly choice = computed<CastChoice>(() => {
    const cast = this.preferences.preferences().cast;
    return isCastChoice(cast) ? cast : DEFAULT_CAST_CHOICE;
  });
  readonly active = computed<CastId>(() => resolveCast(this.choice(), this.theme.active()));

  choose(choice: CastChoice): void {
    this.preferences.change({ cast: choice });
  }
}
