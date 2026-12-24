import type { CardConfig } from './card-catalog';

export interface CardFavorite {
  readonly id: string;
  readonly name: string;
  readonly config: CardConfig;
}
