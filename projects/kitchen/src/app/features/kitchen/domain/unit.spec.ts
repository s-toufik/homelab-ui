import { quantityInUnit, toGrams } from './unit';

describe('toGrams', () => {
  it('converts every European unit to grams', () => {
    expect(toGrams(2, 'kg')).toBe(2000);
    expect(toGrams(3, 'càs')).toBe(45);
    expect(toGrams(1, 'càc')).toBe(5);
    expect(toGrams(1, 'pincée')).toBe(0.5);
    expect(toGrams(2, 'pièce')).toBe(100);
    expect(toGrams(1, 'cl')).toBe(10);
  });
});

describe('quantityInUnit', () => {
  it('keeps the amount between metric units', () => {
    expect(quantityInUnit(100, 'g', 'kg')).toBe(0.1);
    expect(quantityInUnit(0.25, 'kg', 'g')).toBe(250);
    expect(quantityInUnit(100, 'ml', 'cl')).toBe(10);
    expect(quantityInUnit(1.5, 'L', 'ml')).toBe(1500);
    expect(quantityInUnit(333, 'ml', 'L')).toBe(0.333);
    expect(quantityInUnit(250, 'g', 'ml')).toBe(250);
  });

  it('starts a spoon, a pinch or a piece at one', () => {
    expect(quantityInUnit(100, 'g', 'càc')).toBe(1);
    expect(quantityInUnit(100, 'g', 'càs')).toBe(1);
    expect(quantityInUnit(0.5, 'kg', 'pincée')).toBe(1);
    expect(quantityInUnit(3, 'càs', 'pièce')).toBe(1);
  });

  it('weighs spoons, pinches and pieces when going back to a metric unit', () => {
    expect(quantityInUnit(2, 'càs', 'g')).toBe(30);
    expect(quantityInUnit(1, 'pincée', 'g')).toBe(0.5);
    expect(quantityInUnit(2, 'pièce', 'kg')).toBe(0.1);
  });

  it('starts from the usual quantity when there is no amount to keep', () => {
    expect(quantityInUnit(0, 'g', 'kg')).toBe(1);
    expect(quantityInUnit(0, 'càc', 'g')).toBe(100);
  });

  it('leaves the quantity alone when the unit stays', () => {
    expect(quantityInUnit(42, 'g', 'g')).toBe(42);
  });

  it("converts by the ingredient's own weights", () => {
    const flour = { density: 0.62 };
    const garlic = { gramsPerPiece: 5 };
    expect(quantityInUnit(2, 'càs', 'g', flour)).toBe(18.6);
    expect(quantityInUnit(100, 'ml', 'g', { density: 0.92 })).toBe(92);
    expect(quantityInUnit(2, 'pièce', 'g', garlic)).toBe(10);
  });
});

describe("toGrams with an ingredient's weights", () => {
  it('weighs spoons and volumes by density, and a piece by its weight', () => {
    expect(toGrams(1, 'càs', { density: 0.62 })).toBeCloseTo(9.3);
    expect(toGrams(1, 'càc', { density: 1.2 })).toBeCloseTo(6);
    expect(toGrams(3, 'pièce', { gramsPerPiece: 110 })).toBe(330);
    expect(toGrams(250, 'g', { density: 0.5, gramsPerPiece: 5 })).toBe(250);
  });

  it('falls back to 1 g per ml and 50 g a piece', () => {
    expect(toGrams(10, 'cl')).toBe(100);
    expect(toGrams(1, 'pièce')).toBe(50);
  });
});
