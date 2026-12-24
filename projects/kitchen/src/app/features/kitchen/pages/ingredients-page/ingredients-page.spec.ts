import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Ingredient } from '../../domain/ingredient';
import { IngredientRepository } from '../../infrastructure/api/ingredient.repository';
import { IngredientsPage } from './ingredients-page';

type BrowseCall = [string, readonly string[], number, number];

const EVERY_SOURCE = ['ciqual', 'custom', 'openfoodfacts'];

function food(code: string, nameFr: string, source: string, brand: string | null = null) {
  return { ciqualCode: code, nameFr, brand, source } as Ingredient;
}

const crepes = food('custom-1', 'Pâte à crêpes', 'custom');
const mayonnaise = food('off:5000157076397', 'Mayonnaise', 'openfoodfacts', 'Heinz');
const fullPage = Array.from({ length: 50 }, (_, index) =>
  food(`${index}`, `Aliment ${index}`, 'ciqual'),
);

function answer([query, sources, , offset]: BrowseCall): Ingredient[] {
  if (query === 'oig') return [food('20047', 'Oignon, cru', 'ciqual')];
  if (sources.length === 1 && sources[0] === 'custom') return [crepes];
  if (sources.length === 1 && sources[0] === 'openfoodfacts') {
    return query.length > 0 && query.length < 3 ? [] : [mayonnaise];
  }
  return offset === 0 ? fullPage : [mayonnaise];
}

function render(delayMs: (query: string) => number = () => 0) {
  const calls: BrowseCall[] = [];
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: IngredientRepository,
        useValue: {
          browse: async (...call: BrowseCall) => {
            calls.push(call);
            await new Promise((resolve) => setTimeout(resolve, delayMs(call[0])));
            return answer(call);
          },
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(IngredientsPage);
  fixture.detectChanges();
  return { calls, fixture };
}

async function settle(fixture: ComponentFixture<IngredientsPage>, ms = 1000): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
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

function button(fixture: ComponentFixture<IngredientsPage>, label: string): HTMLButtonElement {
  return [...fixture.nativeElement.querySelectorAll('.ingredients-page__pager button')].find(
    (element) => (element as HTMLButtonElement).textContent!.includes(label),
  ) as HTMLButtonElement;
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

    expect(options).toEqual(['All sources', 'CIQUAL', 'Custom', 'Open Food Facts']);
  });

  it('opens on the first fifty of every source', async () => {
    const { calls, fixture } = render();
    await settle(fixture);

    expect(calls).toEqual([['', EVERY_SOURCE, 50, 0]]);
    expect(names(fixture)).toHaveLength(50);
    expect(text(fixture)).toContain('1–50');
  });

  it('moves to the next page and back', async () => {
    const { calls, fixture } = render();
    await settle(fixture);

    button(fixture, 'Next').click();
    await settle(fixture);

    expect(calls.at(-1)).toEqual(['', EVERY_SOURCE, 50, 50]);
    expect(names(fixture)[0]).toContain('Mayonnaise');
    expect(button(fixture, 'Next').disabled).toBe(true);

    button(fixture, 'Previous').click();
    await settle(fixture);

    expect(calls.at(-1)).toEqual(['', EVERY_SOURCE, 50, 0]);
  });

  it('lists only the picked source, from its first page', async () => {
    const { calls, fixture } = render();
    await settle(fixture);
    button(fixture, 'Next').click();
    await settle(fixture);

    pickSource(fixture, 'custom');
    await settle(fixture);

    expect(calls.at(-1)).toEqual(['', ['custom'], 50, 0]);
    expect(names(fixture)).toEqual(['Pâte à crêpes']);
  });

  it('browses store products without a search', async () => {
    const { calls, fixture } = render();

    pickSource(fixture, 'openfoodfacts');
    await settle(fixture);

    expect(calls.at(-1)).toEqual(['', ['openfoodfacts'], 50, 0]);
    expect(names(fixture)[0]).toContain('Mayonnaise');
  });

  it('pages through a search', async () => {
    const { calls, fixture } = render();

    type(fixture, ' oignon ');
    await settle(fixture);
    button(fixture, 'Next').click();
    await settle(fixture);

    expect(calls.at(-1)).toEqual(['oignon', EVERY_SOURCE, 50, 50]);
    expect(text(fixture)).toContain('51–51 for "oignon"');
  });

  it('asks for three letters to search store products alone', async () => {
    const { fixture } = render();
    pickSource(fixture, 'openfoodfacts');

    type(fixture, 'ma');
    await settle(fixture);

    expect(text(fixture)).toContain('Type three letters or more to search store products.');
  });

  it('keeps the latest search when an earlier one answers last', async () => {
    const { fixture } = render((query) => (query === 'oig' ? 2000 : 0));
    await settle(fixture);
    pickSource(fixture, 'custom');
    await settle(fixture);

    type(fixture, 'oig');
    await settle(fixture, 300);
    type(fixture, 'crep');
    await settle(fixture, 3000);

    expect(names(fixture)).toEqual(['Pâte à crêpes']);
    expect(text(fixture)).toContain('for "crep"');
  });
});
