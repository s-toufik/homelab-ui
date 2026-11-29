import type { IngredientLine } from './ingredient-line';
import type { NutritionTotals } from './nutrition';

export const COURSES = ['Trial', 'Starter', 'Main', 'Sauce / Jus', 'Pastry'] as const;

export interface Sensory {
  readonly seasoning: string;
  readonly acidity: string;
  readonly texture: string;
}

export interface Step {
  readonly text: string;
  readonly tags: readonly string[];
}

export interface RecipeDraft {
  readonly title: string;
  readonly subtitle: string;
  readonly course: string;
  readonly portions: number;
  readonly prepTimeMinutes: number;
  readonly cookTimeMinutes: number;
  readonly ingredients: readonly IngredientLine[];
  readonly steps: readonly Step[];
  readonly sensory: Sensory;
  readonly notes: string;
}

export interface RecipeSummary {
  readonly id: string;
  readonly title: string;
  readonly course: string;
  readonly currentVersionNumber: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface RecipeVersion {
  readonly recipeId: string;
  readonly versionNumber: number;
  readonly savedAt: string;
  readonly draft: RecipeDraft;
  readonly nutritionPerPortion: NutritionTotals;
  readonly nutritionTotal: NutritionTotals;
}

export function defaultSensory(): Sensory {
  return { seasoning: 'Balanced', acidity: 'Balanced', texture: 'Spot-On' };
}

export function blankDraft(): RecipeDraft {
  return {
    title: '',
    subtitle: '',
    course: COURSES[0],
    portions: 4,
    prepTimeMinutes: 15,
    cookTimeMinutes: 15,
    ingredients: [],
    steps: [],
    sensory: defaultSensory(),
    notes: '',
  };
}

/** What a save keeps of a draft: ingredient lines without a name and method steps without text are left out. */
export function savableDraft(draft: RecipeDraft): RecipeDraft {
  return {
    ...draft,
    ingredients: draft.ingredients.filter((line) => line.name.trim() !== ''),
    steps: draft.steps.filter((step) => step.text.trim() !== ''),
  };
}

/** Why a draft cannot be saved yet, or null: it needs a title and an ingredient; the method can come later. */
export function draftProblem(draft: RecipeDraft): string | null {
  if (!draft.title.trim()) return 'Give the recipe a title before saving.';
  if (!draft.ingredients.some((line) => line.name.trim() !== '')) {
    return 'Add at least one ingredient before saving.';
  }
  return null;
}

/** Whether saving `draft` would store the same recipe as `saved`. */
export function sameDraft(draft: RecipeDraft, saved: RecipeDraft): boolean {
  return canonical(savableDraft(draft)) === canonical(savableDraft(saved));
}

/* JSON with sorted keys and no unset fields, so two equal drafts read the same whichever code built them. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, part: unknown) =>
    part && typeof part === 'object' && !Array.isArray(part)
      ? Object.fromEntries(
          Object.entries(part)
            .filter(([, field]) => field !== undefined && field !== null)
            .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
        )
      : part,
  );
}
