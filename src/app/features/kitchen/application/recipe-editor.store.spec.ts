import { TestBed } from '@angular/core/testing';
import type { IngredientLine } from '../domain/ingredient-line';
import {
  blankDraft,
  type RecipeDraft,
  type RecipeSummary,
  type RecipeVersion,
} from '../domain/recipe';
import { NotFoundError } from '../infrastructure/api/kitchen-api.client';
import { RecipeRepository } from '../infrastructure/api/recipe.repository';
import { RecipeEditorStore } from './recipe-editor.store';
import { RecipeListStore } from './recipe-list.store';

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

function version(versionNumber: number, draft: RecipeDraft): RecipeVersion {
  const none = { weightGrams: 0, kcal: 0, proteinG: 0, carbG: 0, fatG: 0 };
  return {
    recipeId: 'r1',
    versionNumber,
    savedAt: '2026-11-27T10:00:00Z',
    draft,
    nutritionPerPortion: none,
    nutritionTotal: none,
  };
}

/* The kitchen service, holding one recipe, r1, at version 1. */
class FakeRecipes {
  versions: RecipeVersion[] = [version(1, saved)];
  readonly created: RecipeDraft[] = [];
  readonly sent: RecipeDraft[] = [];
  readonly deleted: string[] = [];
  gone = false;

  async list(): Promise<RecipeSummary[]> {
    return [];
  }
  async listVersions(): Promise<RecipeVersion[]> {
    if (this.gone) throw new NotFoundError('Recipe not found');
    return [...this.versions];
  }
  async create(draft: RecipeDraft): Promise<RecipeSummary> {
    this.created.push(draft);
    this.versions = [version(1, draft)];
    return {
      id: 'r1',
      title: draft.title,
      course: draft.course,
      currentVersionNumber: 1,
      createdAt: '',
      updatedAt: '',
    };
  }
  async saveVersion(_id: string, basedOn: number, draft: RecipeDraft): Promise<RecipeVersion> {
    this.sent.push(draft);
    const next = version(basedOn + 1, draft);
    this.versions.push(next);
    return next;
  }
  async delete(id: string): Promise<void> {
    this.deleted.push(id);
  }
}

function setUp() {
  const recipes = new FakeRecipes();
  TestBed.configureTestingModule({ providers: [{ provide: RecipeRepository, useValue: recipes }] });
  return { recipes, store: TestBed.inject(RecipeEditorStore) };
}

describe('RecipeEditorStore', () => {
  it('saves nothing while the recipe is as it was saved', async () => {
    const { recipes, store } = setUp();
    await store.load('r1');

    expect(store.hasChanges()).toBe(false);
    expect(await store.save()).toBe('unchanged');
    expect(recipes.sent).toEqual([]);
    expect(store.versions().length).toBe(1);
  });

  it('saves a new version once the draft differs, then has nothing more to save', async () => {
    const { recipes, store } = setUp();
    await store.load('r1');

    store.updateDraft({ notes: 'Plus de citron' });
    expect(store.hasChanges()).toBe(true);
    expect(await store.save()).toBe('saved');

    expect(recipes.sent.map((draft) => draft.notes)).toEqual(['Plus de citron']);
    expect(store.latestVersionNumber()).toBe(2);
    expect(store.hasChanges()).toBe(false);
  });

  it('counts an empty ingredient line or step as no change, and leaves them out of a save', async () => {
    const { recipes, store } = setUp();
    await store.load('r1');

    store.addIngredient();
    store.updateIngredient(1, { name: '' });
    store.addStep();
    expect(store.hasChanges()).toBe(false);

    store.updateDraft({ title: 'Beurre blanc minute' });
    expect(await store.save()).toBe('saved');
    expect(recipes.sent[0].ingredients).toEqual([butter]);
    expect(recipes.sent[0].steps).toEqual(saved.steps);
  });

  it('creates a recipe with a title and an ingredient, even without a method', async () => {
    const { recipes, store } = setUp();
    store.newRecipe();

    store.updateDraft({ title: 'Vinaigrette', ingredients: [butter] });

    expect(await store.save()).toBe('created');
    expect(recipes.created.map((draft) => draft.steps)).toEqual([[]]);
  });

  it('asks for a title, then an ingredient, before sending anything', async () => {
    const { recipes, store } = setUp();
    store.newRecipe();

    expect(await store.save()).toBe('invalid');
    expect(store.problem()).toBe('Give the recipe a title before saving.');

    store.updateDraft({ title: 'Vinaigrette' });
    expect(await store.save()).toBe('invalid');
    expect(store.problem()).toBe('Add at least one ingredient before saving.');
    expect(recipes.created).toEqual([]);
  });

  it('starts afresh when the recipe it opens was deleted', async () => {
    const { recipes, store } = setUp();
    recipes.gone = true;

    await store.load('r1');

    expect(store.isNew()).toBe(true);
    expect(store.versions()).toEqual([]);
    expect(store.error()).toBe('That recipe was deleted. Start a new one or open another.');
  });

  it('closes the open recipe when it is deleted from the list, versions and all', async () => {
    const { recipes, store } = setUp();
    await store.load('r1');
    const list = TestBed.inject(RecipeListStore);

    await list.remove('r2');
    expect(store.recipeId()).toBe('r1');

    expect(await list.remove('r1')).toBe(true);
    expect(recipes.deleted).toEqual(['r2', 'r1']);
    expect(store.isNew()).toBe(true);
    expect(store.versions()).toEqual([]);
    expect(store.draft()).toEqual(blankDraft());
  });
});
