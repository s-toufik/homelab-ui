import { Component, computed, inject } from '@angular/core';
import { FeatureIcon } from '@shell/feature-icon/feature-icon';
import { CardCatalogStore } from '../../application/card-catalog.store';
import { CardFavoritesStore } from '../../application/card-favorites.store';
import { WorkspaceStore } from '../../application/workspace.store';
import { cardAppearance, type CardAppearance } from '../../domain/card-appearance';
import type { CardSpec } from '../../domain/card-catalog';
import type { CardFavorite } from '../../domain/card-favorite';

@Component({
  selector: 'app-card-palette',
  imports: [FeatureIcon],
  templateUrl: './card-palette.html',
  styleUrl: './card-palette.scss',
})
export class CardPalette {
  protected readonly workspace = inject(WorkspaceStore);
  protected readonly catalog = inject(CardCatalogStore);
  protected readonly favorites = inject(CardFavoritesStore);
  protected readonly categories = computed(() => this.catalog.catalog()?.palette() ?? []);

  protected look(spec: CardSpec): CardAppearance {
    return cardAppearance(spec.kind, spec);
  }

  protected favoriteLook(favorite: CardFavorite): CardAppearance {
    const kind = favorite.config.kind;
    return cardAppearance(kind, this.catalog.catalog()?.spec(kind) ?? null);
  }
}
