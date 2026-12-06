import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Ingredient, ProductSearch } from '../../domain/ingredient';
import { IngredientRepository } from '../../infrastructure/api/ingredient.repository';
import { IngredientsPage } from './ingredients-page';

const onion = {
  ciqualCode: '20047',
  nameFr: 'Oignon, cru',
  brand: null,
  source: 'ciqual',
} as Ingredient;
const crepes = {
  ciqualCode: 'custom-1',
  nameFr: 'Pâte à crêpes',
  brand: null,
  source: 'custom',
} as Ingredient;
const mayonnaise = {
  ciqualCode: 'off:5000157076397',
  nameFr: 'Mayonnaise',
  brand: 'Heinz',
  source: 'openfoodfacts',
} as Ingredient;

function render(
  catalog: Ingredient[] = [onion],
  stores: ProductSearch = { products: [mayonnaise], status: 'ok' },
) {
  const calls = {
    listAll: [] as unknown[][],
    search: [] as unknown[][],
    searchProducts: [] as string[],
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: IngredientRepository,
        useValue: {
          listAll: async (...args: unknown[]) => {
            calls.listAll.push(args);
            return args[2] === 'custom' ? [crepes] : [onion, crepes];
          },
          search: async (...args: unknown[]) => {
            calls.search.push(args);
            return catalog;
          },
          searchProducts: async (query: string) => {
            calls.searchProducts.push(query);
            return stores;
          },
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(IngredientsPage);
  fixture.detectChanges();
  return { calls, fixture };
}

async function settle(fixture: ComponentFixture<IngredientsPage>): Promise<void> {
  await vi.advanceTimersByTimeAsync(1000);
  fixture.detectChanges();
}

function pickSource(fixture: ComponentFixture<IngredientsPage>, source: string): void {
  const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
  select.value = source;
  select.dispatchEvent(new Event('change'));
}

function type(fixture: ComponentFixture<IngredientsPage>, query: string): void {
  const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="search"]');
  input.value = query;
  input.dispatchEvent(new Event('input'));
}

function names(fixture: ComponentFixture<IngredientsPage>): string[] {
  return [...fixture.nativeElement.querySelectorAll('tbody tr td:first-child')].map((cell) =>
    (cell as HTMLElement).textContent!.trim(),
  );
}

function text(fixture: ComponentFixture<IngredientsPage>): string {
  return (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');
}

describe('IngredientsPage', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('offers every source in the dropdown', async () => {
    const { fixture } = render();
    await settle(fixture);

    const options = [...fixture.nativeElement.querySelectorAll('select option')].map((option) =>
      (option as HTMLOptionElement).textContent!.trim(),
    );

    expect(options).toEqual(['All sources', 'CIQUAL', 'Added here', 'Open Food Facts']);
  });

  it('lists only the picked source, from its first page', async () => {
    const { calls, fixture } = render();
    await settle(fixture);

    pickSource(fixture, 'custom');
    await settle(fixture);

    expect(calls.listAll.at(-1)).toEqual([50, 0, 'custom']);
    expect(names(fixture)).toEqual(['Pâte à crêpes']);
  });

  it('leaves the stores alone when a catalog source is picked', async () => {
    const { calls, fixture } = render();
    pickSource(fixture, 'ciqual');

    type(fixture, 'oignon');
    await settle(fixture);

    expect(calls.search.at(-1)).toEqual(['oignon', 200, 'ciqual']);
    expect(calls.searchProducts).toEqual([]);
    expect(names(fixture)).toEqual(['Oignon, cru']);
  });

  it('asks for a search when Open Food Facts is picked', async () => {
    const { calls, fixture } = render();
    await settle(fixture);
    const listed = calls.listAll.length;

    pickSource(fixture, 'openfoodfacts');
    await settle(fixture);

    expect(calls.listAll.length).toBe(listed);
    expect(text(fixture)).toContain('Type three letters or more to find store products.');
  });

  it('searches only the stores when Open Food Facts is picked', async () => {
    const { calls, fixture } = render();
    pickSource(fixture, 'openfoodfacts');

    type(fixture, 'mayo');
    await settle(fixture);

    expect(calls.search).toEqual([]);
    expect(calls.searchProducts).toEqual(['mayo']);
    expect(names(fixture)[0]).toContain('Mayonnaise');
    expect(text(fixture)).toContain('1 in stores for "mayo"');
  });

  it('says the stores are unavailable when nothing else matched', async () => {
    const { fixture } = render([], { products: [], status: 'unavailable' });

    type(fixture, 'nutella');
    await settle(fixture);

    expect(text(fixture)).toContain(
      'No ingredients match "nutella", and store products are unavailable.',
    );
  });
});
