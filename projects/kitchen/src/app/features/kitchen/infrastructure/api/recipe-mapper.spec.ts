import { blankDraft } from '../../domain/recipe';
import { draftToJson, recipeVersionFromJson, type RecipeVersionJson } from './recipe-mapper';

const garlic = {
  name: 'Ail, cru',
  quantity: 2,
  unit: 'pièce' as const,
  kcalPer100g: 131,
  proteinPer100g: 5.8,
  carbPer100g: 21.2,
  fatPer100g: 0.5,
  ingredientRefId: '11000',
  gramsPerPiece: 5,
};

describe('recipe mapping', () => {
  it("sends and reads back each line's own weights", () => {
    const json = draftToJson({ ...blankDraft(), title: 'Aïoli', ingredients: [garlic] });
    expect(json.ingredients[0]).toEqual(
      expect.objectContaining({ grams_per_piece: 5, density: null }),
    );

    const none = { weight_grams: 0, kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 };
    const version = recipeVersionFromJson({
      recipe_id: 'r1',
      version_number: 1,
      saved_at: '2026-11-28T10:00:00Z',
      draft: json,
      nutrition_per_portion: none,
      nutrition_total: none,
    } as RecipeVersionJson);

    expect(version.draft.ingredients[0]).toEqual(garlic);
  });

  it('reads a line saved before lines had weights', () => {
    const json = draftToJson({ ...blankDraft(), title: 'Aïoli', ingredients: [garlic] });
    const { grams_per_piece: _piece, density: _density, ...older } = json.ingredients[0];
    const none = { weight_grams: 0, kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 };

    const version = recipeVersionFromJson({
      recipe_id: 'r1',
      version_number: 1,
      saved_at: '2026-11-28T10:00:00Z',
      draft: { ...json, ingredients: [older] },
      nutrition_per_portion: none,
      nutrition_total: none,
    } as RecipeVersionJson);

    expect(version.draft.ingredients[0].gramsPerPiece).toBeUndefined();
  });
});
