import { Injectable, inject, signal } from '@angular/core';
import { withoutId } from '@shared/utils/by-id';
import type { CardConfig } from '../domain/card-catalog';
import type { CardFavorite } from '../domain/card-favorite';
import type { ListState } from './list-state';
import { CARD_FAVORITE_REPOSITORY } from './tasker-tokens';

@Injectable({ providedIn: 'root' })
export class CardFavoritesStore {
  private readonly repository = inject(CARD_FAVORITE_REPOSITORY);

  readonly favorites = signal<readonly CardFavorite[]>([]);
  readonly state = signal<ListState>('loading');
  readonly error = signal<string | null>(null);

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.state.set('loading');
    this.error.set(null);
    try {
      this.favorites.set(await this.repository.list());
      this.state.set('ready');
    } catch (error) {
      this.error.set((error as Error).message);
      this.state.set('error');
    }
  }

  async add(name: string, config: CardConfig): Promise<boolean> {
    try {
      const favorite = await this.repository.add(name, config);
      this.favorites.update((favorites) => [...favorites, favorite]);
      this.error.set(null);
      return true;
    } catch (error) {
      this.error.set((error as Error).message);
      return false;
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.repository.remove(id);
      this.favorites.update((favorites) => withoutId(favorites, id));
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
