import { Injectable, inject, signal } from '@angular/core';
import type { CardCatalog } from '../domain/card-catalog';
import type { ListState } from './list-state';
import { CARD_CATALOG_REPOSITORY } from './tasker-tokens';

@Injectable({ providedIn: 'root' })
export class CardCatalogStore {
  private readonly repository = inject(CARD_CATALOG_REPOSITORY);

  readonly catalog = signal<CardCatalog | null>(null);
  readonly state = signal<ListState>('loading');
  readonly error = signal<string | null>(null);

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.state.set('loading');
    this.error.set(null);
    try {
      this.catalog.set(await this.repository.load());
      this.state.set('ready');
    } catch (error) {
      this.error.set((error as Error).message);
      this.state.set('error');
    }
  }
}
