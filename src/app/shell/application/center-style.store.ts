import { Injectable, computed, inject } from '@angular/core';
import { PreferencesStore } from '@shared/application/preferences.store';
import { DEFAULT_CENTER_STYLE, isCenterStyle, type CenterStyleId } from '../domain/center-style';

@Injectable({ providedIn: 'root' })
export class CenterStyleStore {
  private readonly preferences = inject(PreferencesStore);

  readonly style = computed<CenterStyleId>(() => {
    const style = this.preferences.preferences().centerStyle;
    return isCenterStyle(style) ? style : DEFAULT_CENTER_STYLE;
  });

  choose(style: CenterStyleId): void {
    this.preferences.change({ centerStyle: style });
  }
}
