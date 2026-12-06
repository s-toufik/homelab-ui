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
  type ProductSearch,
} from '../../domain/ingredient';
import { IngredientRepository } from '../../infrastructure/api/ingredient.repository';

const PAGE_SIZE = 50;
const SEARCH_LIMIT = 200;
const SEARCH_DEBOUNCE_MS = 250;
const MIN_SEARCH_LENGTH = 2;
const PRODUCT_DEBOUNCE_MS = 300;
const MIN_PRODUCT_SEARCH_LENGTH = 3;
const PRODUCT_LIMIT = 12;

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
  private productTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly pageSize = PAGE_SIZE;
  protected readonly sources = INGREDIENT_SOURCES;
  protected readonly sourceName = sourceName;
  protected readonly ingredients = signal<readonly Ingredient[]>([]);
  protected readonly state = signal<LoadState>('loading');
  protected readonly error = signal<string | null>(null);
  protected readonly offset = signal(0);
  protected readonly search = signal('');
  protected readonly source = signal('');
  protected readonly searching = computed(() => this.search().trim().length >= MIN_SEARCH_LENGTH);
  protected readonly showsCatalog = computed(() => this.source() !== STORE_PRODUCT_SOURCE);
  protected readonly showsProducts = computed(
    () => !this.source() || this.source() === STORE_PRODUCT_SOURCE,
  );
  protected readonly detailCode = signal<string | null>(null);
  protected readonly products = signal<readonly Ingredient[]>([]);
  protected readonly productStatus = signal<'idle' | 'searching' | ProductSearch['status']>('idle');
  protected readonly rows = computed(() => [...this.ingredients(), ...this.products()]);

  protected readonly emptyMessage = computed(() => {
    const query = this.search().trim();
    const storesUnavailable = this.productStatus() === 'unavailable';
    if (this.productStatus() === 'searching') return 'Looking in stores…';
    if (!this.showsCatalog()) {
      if (query.length < MIN_PRODUCT_SEARCH_LENGTH) {
        return 'Type three letters or more to find store products.';
      }
      if (storesUnavailable) return 'Store products are unavailable.';
    }
    if (!this.searching()) {
      return this.source()
        ? 'No ingredients from this source yet.'
        : 'No ingredients in the catalog yet.';
    }
    return storesUnavailable
      ? `No ingredients match "${query}", and store products are unavailable.`
      : `No ingredients match "${query}".`;
  });

  protected readonly resultCount = computed(() => {
    const counts = [];
    if (this.showsCatalog()) counts.push(`${this.ingredients().length} in the catalog`);
    if (!this.showsCatalog() || this.products().length > 0) {
      counts.push(`${this.products().length} in stores`);
    }
    return `${counts.join(', ')} for "${this.search().trim()}"`;
  });

  protected openDetails(ciqualCode: string): void {
    this.detailCode.set(ciqualCode);
  }

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.state.set('loading');
    this.error.set(null);
    try {
      this.ingredients.set(await this.fetchCatalog());
      this.state.set('ready');
    } catch (error) {
      this.error.set((error as Error).message);
      this.state.set('error');
    }
  }

  protected onSearchInput(value: string): void {
    this.search.set(value);
    this.offset.set(0);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => void this.load(), SEARCH_DEBOUNCE_MS);
    this.searchProducts(value);
  }

  protected onSourceChange(value: string): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.source.set(value);
    this.offset.set(0);
    this.searchProducts(this.search());
    void this.load();
  }

  protected clearSearch(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.search.set('');
    this.offset.set(0);
    this.searchProducts('');
    void this.load();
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

  protected readonly pageFirst = () => this.offset() + 1;
  protected readonly pageLast = () => this.offset() + this.ingredients().length;

  private fetchCatalog(): Promise<readonly Ingredient[]> {
    if (!this.showsCatalog()) return Promise.resolve([]);
    const source = this.source() || null;
    return this.searching()
      ? this.repository.search(this.search().trim(), SEARCH_LIMIT, source)
      : this.repository.listAll(PAGE_SIZE, this.offset(), source);
  }

  private searchProducts(value: string): void {
    if (this.productTimer) clearTimeout(this.productTimer);
    const query = value.trim();
    if (!this.showsProducts() || query.length < MIN_PRODUCT_SEARCH_LENGTH) {
      this.products.set([]);
      this.productStatus.set('idle');
      return;
    }
    this.productStatus.set('searching');
    this.productTimer = setTimeout(async () => {
      const { products, status } = await this.repository.searchProducts(query, PRODUCT_LIMIT);
      if (this.search().trim() !== query || !this.showsProducts()) return;
      this.products.set(products);
      this.productStatus.set(status);
    }, PRODUCT_DEBOUNCE_MS);
  }
}
