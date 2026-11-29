import { Injectable, inject, signal } from '@angular/core';
import type { Ingredient, ProductSearch } from '../domain/ingredient';
import { IngredientRepository } from '../infrastructure/api/ingredient.repository';

const DEBOUNCE_MS = 250;
const MIN_QUERY_LENGTH = 2;
/* Store products, hundreds of thousands of them, need three letters to use their search index. */
const PRODUCT_DEBOUNCE_MS = 300;
const MIN_PRODUCT_QUERY_LENGTH = 3;

export type ProductStatus = 'idle' | 'searching' | ProductSearch['status'];

@Injectable()
export class IngredientSearchStore {
  private readonly repository = inject(IngredientRepository);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private productTimer: ReturnType<typeof setTimeout> | null = null;

  readonly query = signal('');
  readonly results = signal<readonly Ingredient[]>([]);
  readonly searching = signal(false);
  /** Store products matching the query, shown after the catalog's foods. */
  readonly products = signal<readonly Ingredient[]>([]);
  readonly productStatus = signal<ProductStatus>('idle');

  search(query: string): void {
    this.query.set(query);
    this.stopTimers();
    const length = query.trim().length;
    if (length < MIN_QUERY_LENGTH) {
      this.results.set([]);
      this.searching.set(false);
    } else {
      this.searching.set(true);
      this.timer = setTimeout(() => void this.run(query), DEBOUNCE_MS);
    }
    if (length < MIN_PRODUCT_QUERY_LENGTH) {
      this.products.set([]);
      this.productStatus.set('idle');
    } else {
      this.productStatus.set('searching');
      this.productTimer = setTimeout(() => void this.runProducts(query), PRODUCT_DEBOUNCE_MS);
    }
  }

  clear(): void {
    this.stopTimers();
    this.query.set('');
    this.results.set([]);
    this.searching.set(false);
    this.products.set([]);
    this.productStatus.set('idle');
  }

  private stopTimers(): void {
    if (this.timer) clearTimeout(this.timer);
    if (this.productTimer) clearTimeout(this.productTimer);
  }

  private async run(query: string): Promise<void> {
    try {
      const results = await this.repository.search(query);
      if (this.query() === query) this.results.set(results);
    } catch {
      this.results.set([]);
    } finally {
      if (this.query() === query) this.searching.set(false);
    }
  }

  private async runProducts(query: string): Promise<void> {
    const { products, status } = await this.repository.searchProducts(query.trim());
    if (this.query() !== query) return;
    this.products.set(products);
    this.productStatus.set(status);
  }
}
