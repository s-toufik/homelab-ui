import type { IngredientLine } from './ingredient-line';
import { blankDraft, draftProblem, sameDraft, savableDraft, type RecipeDraft } from './recipe';

const butter: IngredientLine = {
  name: 'Beurre doux',
  quantity: 20,
  unit: 'g',
  kcalPer100g: 745,
  proteinPer100g: 0.7,
  carbPer100g: 0.6,
  fatPer100g: 82,
};

const saved: RecipeDraft = {
  ...blankDraft(),
  title: 'Beurre blanc',
  ingredients: [butter],
  steps: [{ text: 'Réduire le vin et l’échalote', tags: [] }],
};

describe('savableDraft', () => {
  it('leaves out ingredient lines without a name and steps without text', () => {
    const draft = savableDraft({
      ...saved,
      ingredients: [butter, { ...butter, name: '  ' }],
      steps: [...saved.steps, { text: '', tags: [] }],
    });

    expect(draft.ingredients).toEqual([butter]);
    expect(draft.steps).toEqual(saved.steps);
  });
});

describe('draftProblem', () => {
  it('needs a title and an ingredient, but no method', () => {
    expect(draftProblem(blankDraft())).toBe('Give the recipe a title before saving.');
    expect(draftProblem({ ...blankDraft(), title: 'Vinaigrette' })).toBe(
      'Add at least one ingredient before saving.',
    );
    expect(
      draftProblem({ ...blankDraft(), title: 'Vinaigrette', ingredients: [butter] }),
    ).toBeNull();
  });

  it('does not count an ingredient line without a name', () => {
    expect(draftProblem({ ...saved, ingredients: [{ ...butter, name: '' }] })).toBe(
      'Add at least one ingredient before saving.',
    );
  });
});

describe('sameDraft', () => {
  it('sees the same recipe whatever order its fields were written in', () => {
    const { title, ...rest } = saved;
    const rewritten = { ...rest, title, ingredients: [{ ...butter, ingredientRefId: undefined }] };

    expect(sameDraft(rewritten, saved)).toBe(true);
  });

  it('ignores the empty lines and steps a save would leave out', () => {
    const draft = { ...saved, steps: [...saved.steps, { text: ' ', tags: [] }] };

    expect(sameDraft(draft, saved)).toBe(true);
  });

  it('sees any change that would be saved', () => {
    expect(sameDraft({ ...saved, portions: 6 }, saved)).toBe(false);
    expect(sameDraft({ ...saved, ingredients: [{ ...butter, quantity: 25 }] }, saved)).toBe(false);
    expect(sameDraft({ ...saved, steps: [] }, saved)).toBe(false);
  });
});
