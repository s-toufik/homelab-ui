import type { FoodClassification, NutritionalComposition } from './nutritional-composition';

export interface Ingredient {
  /** The catalog code: a CIQUAL code, or `off:` and the barcode for a store product. */
  readonly ciqualCode: string;
  readonly nameFr: string;
  readonly scientificName: string | null;
  /** A store product's brand, e.g. Heinz; null for a CIQUAL food. */
  readonly brand: string | null;
  readonly classification: FoodClassification;
  readonly kcalPer100g: number;
  readonly proteinPer100g: number;
  readonly carbPer100g: number;
  readonly fatPer100g: number;
  readonly source: string;
  readonly sourceVersion: string;
  readonly nutrition: NutritionalComposition;
  /** Usual weights a recipe line takes from it: one piece in grams, grams per ml for spoons. */
  readonly gramsPerPiece: number | null;
  readonly density: number | null;
}

/** Store products imported from Open Food Facts, and whether the search could run. */
export interface ProductSearch {
  readonly products: readonly Ingredient[];
  readonly status: 'ok' | 'unavailable';
}

const PRODUCT_PREFIX = 'off:';
const SOURCE_NAMES: Readonly<Record<string, string>> = {
  ciqual: 'CIQUAL',
  openfoodfacts: 'Open Food Facts',
  custom: 'Added here',
};

/** The barcode of a store product's catalog code, or null for any other ingredient. */
export function barcodeOf(code: string | null | undefined): string | null {
  return code?.startsWith(PRODUCT_PREFIX) ? code.slice(PRODUCT_PREFIX.length) : null;
}

/** The product's own page on Open Food Facts, where its label can be checked or corrected. */
export function productPage(code: string): string | null {
  const barcode = barcodeOf(code);
  return barcode ? `https://fr.openfoodfacts.org/produit/${barcode}` : null;
}

export function sourceName(source: string): string {
  return SOURCE_NAMES[source] ?? source;
}

/** The name a recipe line takes: a store product keeps its brand, e.g. "Mayonnaise (Heinz)". */
export function lineName(ingredient: Ingredient): string {
  const { nameFr, brand } = ingredient;
  if (!brand || nameFr.toLowerCase().includes(brand.toLowerCase())) return nameFr;
  return `${nameFr} (${brand})`;
}
