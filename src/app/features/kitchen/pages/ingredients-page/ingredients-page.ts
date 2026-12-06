import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { IngredientDetailModal } from '../../components/ingredient-detail/ingredient-detail-modal';
import {
  INGREDIENT_SOURCES,
  STORE_PRODUCT_SOURCE,
  sourceName,
  type Ingredient,
} from '../../domain/ingredient';
import { IngredientRepository } from '../../infrastructure/api/ingredient.repository';

const PAGE_SIZE = 50;
const SEARCH_DEBOUNCE_MS = 250;
const MIN_SEARCH_LENGTH = 2;
const MIN_PRODUCT_SEARCH_LENGTH = 3;

type LoadState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-ingredients-page',
  imports: [PageHeader, RouterLink, FormsModule, IngredientDetailModal],
  templateUrl: './ingredients-page.html',
  styleUrl: './ingredients-page.scss',
})
export class IngredientsPage {
  private readonly repository = inject(IngredientRepository);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private latestRequest = 0;

  protected readonly pageSize = PAGE_SIZE;
  protected readonly sources = INGREDIENT_SOURCES;
  protected readonly sourceName = sourceName;
  protected readonly ingredients = signal<readonly Ingredient[]>([]);
  protected readonly state = signal<LoadState>('loading');
  protected readonly error = signal<string | null>(null);
  protected readonly offset = signal(0);
  protected readonly search = signal('');
  protected readonly source = signal('');
  protected readonly detailCode = signal<string | null>(null);
  protected readonly query = computed(() => {
    const query = this.search().trim();
    return query.length >= MIN_SEARCH_LENGTH ? query : '';
  });
  private readonly pickedSources = computed(() =>
    this.source() ? [this.source()] : INGREDIENT_SOURCES,
  );

  protected readonly emptyMessage = computed(() => {
    const query = this.query();
    const storesOnly = this.source() === STORE_PRODUCT_SOURCE;
    if (storesOnly && query && query.length < MIN_PRODUCT_SEARCH_LENGTH) {
      return 'Type three letters or more to search store products.';
    }
    if (query) return `No ingredients match "${query}".`;
    return this.source() ? 'No ingredients from this source yet.' : 'No ingredients yet.';
  });

  protected readonly pageLabel = computed(() => {
    const range = `${this.offset() + 1}–${this.offset() + this.ingredients().length}`;
    return this.query() ? `${range} for "${this.query()}"` : range;
  });

  constructor() {
    void this.load();
  }

  protected openDetails(ciqualCode: string): void {
    this.detailCode.set(ciqualCode);
  }

  async load(): Promise<void> {
    const request = ++this.latestRequest;
    this.state.set('loading');
    this.error.set(null);
    try {
      const page = await this.repository.browse(
        this.query(),
        this.pickedSources(),
        PAGE_SIZE,
        this.offset(),
      );
      if (request !== this.latestRequest) return;
      this.ingredients.set(page);
      this.state.set('ready');
    } catch (error) {
      if (request !== this.latestRequest) return;
      this.error.set((error as Error).message);
      this.state.set('error');
    }
  }

  protected onSearchInput(value: string): void {
    this.search.set(value);
    this.restart(SEARCH_DEBOUNCE_MS);
  }

  protected onSourceChange(value: string): void {
    this.source.set(value);
    this.restart(0);
  }

  protected clearSearch(): void {
    this.search.set('');
    this.restart(0);
  }

  protected previous(): void {
    this.offset.set(Math.max(0, this.offset() - PAGE_SIZE));
    void this.load();
  }

  protected next(): void {
    if (this.ingredients().length < PAGE_SIZE) return;
    this.offset.update((current) => current + PAGE_SIZE);
    void this.load();
  }

  private restart(delayMs: number): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.offset.set(0);
    if (delayMs === 0) {
      void this.load();
      return;
    }
    this.searchTimer = setTimeout(() => void this.load(), delayMs);
  }
}
