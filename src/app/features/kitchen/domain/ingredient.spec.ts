import { barcodeOf, lineName, productPage, sourceName, type Ingredient } from './ingredient';

function ingredient(nameFr: string, brand: string | null, ciqualCode = 'off:5000157076397') {
  return { nameFr, brand, ciqualCode } as Ingredient;
}

describe('store products', () => {
  it('keeps the brand in the name a recipe line takes', () => {
    expect(lineName(ingredient('Mayonnaise', 'Heinz'))).toBe('Mayonnaise (Heinz)');
    expect(lineName(ingredient('Heinz Mayonnaise', 'Heinz'))).toBe('Heinz Mayonnaise');
    expect(lineName(ingredient('Oignon, cru', null, '20047'))).toBe('Oignon, cru');
  });

  it('reads the barcode of a store product and links to its label', () => {
    expect(barcodeOf('off:5000157076397')).toBe('5000157076397');
    expect(barcodeOf('20047')).toBeNull();
    expect(barcodeOf(undefined)).toBeNull();
    expect(productPage('off:5000157076397')).toBe(
      'https://fr.openfoodfacts.org/produit/5000157076397',
    );
    expect(productPage('20047')).toBeNull();
  });

  it('names each source', () => {
    expect(sourceName('ciqual')).toBe('CIQUAL');
    expect(sourceName('openfoodfacts')).toBe('Open Food Facts');
    expect(sourceName('custom')).toBe('Added here');
    expect(sourceName('elsewhere')).toBe('elsewhere');
  });
});
