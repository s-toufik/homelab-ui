import { Injectable, inject } from '@angular/core';
import type { CardConfig } from '../../domain/card-catalog';
import type { CardFavorite } from '../../domain/card-favorite';
import type { CardFavoriteRepository } from '../../domain/repositories';
import { TaskerApi } from './tasker-api';

interface FavoriteRow {
  readonly id: string;
  readonly name: string;
  readonly config: CardConfig;
}

interface FavoriteListRow {
  readonly favorites: readonly FavoriteRow[];
}

@Injectable({ providedIn: 'root' })
export class TaskerApiCardFavoriteRepository implements CardFavoriteRepository {
  private readonly api = inject(TaskerApi);

  async list(): Promise<CardFavorite[]> {
    const { favorites } = await this.api.get<FavoriteListRow>('/favorites');
    return favorites.map(toFavorite);
  }

  async add(name: string, config: CardConfig): Promise<CardFavorite> {
    return toFavorite(await this.api.post<FavoriteRow>('/favorites', { name, config }));
  }

  async remove(id: string): Promise<void> {
    await this.api.delete(`/favorites/${encodeURIComponent(id)}`);
  }
}

function toFavorite(row: FavoriteRow): CardFavorite {
  return { id: row.id, name: row.name, config: row.config };
}
