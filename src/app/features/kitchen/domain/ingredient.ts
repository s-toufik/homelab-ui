import type { FoodClassification, NutritionalComposition } from './nutritional-composition';

export interface Ingredient {
  readonly ciqualCode: string;
  readonly nameFr: string;
  readonly scientificName: string | null;
  readonly brand: string | null;
  readonly classification: FoodClassification;
  readonly kcalPer100g: number;
  readonly proteinPer100g: number;
  readonly carbPer100g: number;
  readonly fatPer100g: number;
  readonly source: string;
  readonly sourceVersion: string;
  readonly nutrition: NutritionalComposition;
  readonly gramsPerPiece: number | null;
  readonly density: number | null;
}

export interface ProductSearch {
  readonly products: readonly Ingredient[];
  readonly status: 'ok' | 'unavailable';
}

const PRODUCT_PREFIX = 'off:';
export const STORE_PRODUCT_SOURCE = 'openfoodfacts';
const SOURCE_NAMES: Readonly<Record<string, string>> = {
  ciqual: 'CIQUAL',
  custom: 'Added here',
  [STORE_PRODUCT_SOURCE]: 'Open Food Facts',
};
export const INGREDIENT_SOURCES: readonly string[] = Object.keys(SOURCE_NAMES);

export function barcodeOf(code: string | null | undefined): string | null {
  return code?.startsWith(PRODUCT_PREFIX) ? code.slice(PRODUCT_PREFIX.length) : null;
}

export function productPage(code: string): string | null {
  const barcode = barcodeOf(code);
  return barcode ? `https://fr.openfoodfacts.org/produit/${barcode}` : null;
}

export function sourceName(source: string): string {
  return SOURCE_NAMES[source] ?? source;
}

export function lineName(ingredient: Ingredient): string {
  const { nameFr, brand } = ingredient;
  if (!brand || nameFr.toLowerCase().includes(brand.toLowerCase())) return nameFr;
  return `${nameFr} (${brand})`;
}
