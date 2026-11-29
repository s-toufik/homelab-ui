export const UNITS = ['g', 'kg', 'ml', 'cl', 'L', 'càs', 'càc', 'pincée', 'pièce'] as const;

export type Unit = (typeof UNITS)[number];

/** An ingredient's own weights: one piece in grams, and grams per millilitre for spoons and volumes. */
export interface UnitWeights {
  readonly gramsPerPiece?: number;
  readonly density?: number;
}

/** Without an ingredient's own weights, a millilitre weighs a gram and a piece 50 g. */
export const DEFAULT_DENSITY = 1;
export const DEFAULT_GRAMS_PER_PIECE = 50;
const PINCH_GRAMS = 0.5;

const GRAMS: Partial<Record<Unit, number>> = { g: 1, kg: 1000 };
const MILLILITRES: Partial<Record<Unit, number>> = { ml: 1, cl: 10, L: 1000, càs: 15, càc: 5 };

/** What a recipe usually asks for in each unit: 100 g or 100 ml, but one spoon, one pinch, one piece. */
export const USUAL_QUANTITY: Readonly<Record<Unit, number>> = {
  g: 100,
  kg: 1,
  ml: 100,
  cl: 10,
  L: 1,
  càs: 1,
  càc: 1,
  pincée: 1,
  pièce: 1,
};

const METRIC: ReadonlySet<Unit> = new Set<Unit>(['g', 'kg', 'ml', 'cl', 'L']);

/** The weight of a quantity: spoons and volumes by the ingredient's density, pieces by its weight. */
export function toGrams(quantity: number, unit: Unit, weights: UnitWeights = {}): number {
  const grams = GRAMS[unit];
  if (grams !== undefined) return quantity * grams;
  if (unit === 'pincée') return quantity * PINCH_GRAMS;
  if (unit === 'pièce') return quantity * (weights.gramsPerPiece || DEFAULT_GRAMS_PER_PIECE);
  return quantity * (MILLILITRES[unit] ?? 1) * (weights.density || DEFAULT_DENSITY);
}

/**
 * The quantity a line shows once its unit changes. A metric unit keeps the same amount, by the
 * ingredient's weights: 250 g becomes 0.25 kg, and 2 càs of flour become 19 g. A spoon, a pinch or a
 * piece starts from its usual quantity instead, so 100 g turns into 1 càc, not 20.
 */
export function quantityInUnit(
  quantity: number,
  from: Unit,
  to: Unit,
  weights: UnitWeights = {},
): number {
  if (from === to) return quantity;
  if (!METRIC.has(to) || !(quantity > 0)) return USUAL_QUANTITY[to];
  const amount = toGrams(quantity, from, weights) / toGrams(1, to, weights);
  return Math.round(amount * 1000) / 1000;
}
