import { TestBed } from '@angular/core/testing';
import type { Ingredient, ProductSearch } from '../domain/ingredient';
import { IngredientRepository } from '../infrastructure/api/ingredient.repository';
import { IngredientSearchStore } from './ingredient-search.store';

const onion = { ciqualCode: '20047', nameFr: 'Oignon, cru', brand: null } as Ingredient;
const mayonnaise = {
  ciqualCode: 'off:5000157076397',
  nameFr: 'Mayonnaise',
  brand: 'Heinz',
} as Ingredient;

function setUp(answer: ProductSearch = { products: [mayonnaise], status: 'ok' }) {
  const calls = { foods: [] as string[], products: [] as string[] };
  TestBed.configureTestingModule({
    providers: [
      IngredientSearchStore,
      {
        provide: IngredientRepository,
        useValue: {
          search: async (query: string) => {
            calls.foods.push(query);
            return [onion];
          },
          searchProducts: async (query: string) => {
            calls.products.push(query);
            return answer;
          },
        },
      },
    ],
  });
  return { calls, store: TestBed.inject(IngredientSearchStore) };
}

describe('IngredientSearchStore', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('lists the catalog first, then store products once typing pauses', async () => {
    const { calls, store } = setUp();

    store.search('mayo');
    await vi.advanceTimersByTimeAsync(260);
    expect(store.results()).toEqual([onion]);
    expect(store.productStatus()).toBe('searching');
    expect(calls.products).toEqual([]);

    await vi.advanceTimersByTimeAsync(100);
    expect(calls.products).toEqual(['mayo']);
    expect(store.products()).toEqual([mayonnaise]);
    expect(store.productStatus()).toBe('ok');
  });

  it('asks for store products once for a word typed letter by letter', async () => {
    const { calls, store } = setUp();

    for (const query of ['may', 'mayo', 'mayon', 'mayonnaise']) {
      store.search(query);
      await vi.advanceTimersByTimeAsync(150);
    }
    await vi.advanceTimersByTimeAsync(500);

    expect(calls.products).toEqual(['mayonnaise']);
  });

  it('leaves the stores alone below three letters', async () => {
    const { calls, store } = setUp();

    store.search('ma');
    await vi.advanceTimersByTimeAsync(1000);

    expect(calls.foods).toEqual(['ma']);
    expect(calls.products).toEqual([]);
    expect(store.productStatus()).toBe('idle');
  });

  it('says when store products are unavailable', async () => {
    const { store } = setUp({ products: [], status: 'unavailable' });

    store.search('mayonnaise');
    await vi.advanceTimersByTimeAsync(1000);

    expect(store.productStatus()).toBe('unavailable');
    expect(store.products()).toEqual([]);
  });

  it('clears both lists', async () => {
    const { store } = setUp();
    store.search('mayonnaise');
    await vi.advanceTimersByTimeAsync(1000);

    store.clear();

    expect(store.results()).toEqual([]);
    expect(store.products()).toEqual([]);
    expect(store.productStatus()).toBe('idle');
  });
});
