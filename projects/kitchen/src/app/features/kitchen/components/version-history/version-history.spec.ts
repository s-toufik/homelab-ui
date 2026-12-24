import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { KitchenToastStore } from '../../application/kitchen-toast.store';
import { RecipeEditorStore } from '../../application/recipe-editor.store';
import type { IngredientLine } from '../../domain/ingredient-line';
import { blankDraft, type RecipeDraft } from '../../domain/recipe';
import { RecipeRepository } from '../../infrastructure/api/recipe.repository';
import { VersionHistory } from './version-history';

function render(repository: object = {}): ComponentFixture<VersionHistory> {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: RecipeRepository,
        useValue: { list: () => new Promise(() => {}), ...repository },
      },
    ],
  });
  const fixture = TestBed.createComponent(VersionHistory);
  fixture.detectChanges();
  return fixture;
}

function saveButton(fixture: ComponentFixture<VersionHistory>): HTMLButtonElement {
  return fixture.nativeElement.querySelector('button');
}

describe('VersionHistory', () => {
  it('names the action: Create for a new recipe, then Save, Saving… while it saves', () => {
    const fixture = render();
    expect(saveButton(fixture).textContent?.trim()).toBe('Create');
    expect(saveButton(fixture).getAttribute('aria-label')).toBe('Create recipe');

    const store = TestBed.inject(RecipeEditorStore);
    store.recipeId.set('r1');
    fixture.detectChanges();
    expect(saveButton(fixture).textContent?.trim()).toBe('Save');
    expect(saveButton(fixture).getAttribute('aria-label')).toBe('Save version');

    store.state.set('saving');
    fixture.detectChanges();
    expect(saveButton(fixture).textContent?.trim()).toBe('Saving…');
    expect(saveButton(fixture).disabled).toBe(true);
  });

  it('reads Saved while nothing changed, and a click sends nothing', async () => {
    const saveVersion = vi.fn();
    const fixture = render({ saveVersion });
    const butter: IngredientLine = {
      name: 'Beurre doux',
      quantity: 20,
      unit: 'g',
      kcalPer100g: 745,
      proteinPer100g: 0.7,
      carbPer100g: 0.6,
      fatPer100g: 82,
    };
    const draft: RecipeDraft = { ...blankDraft(), title: 'Beurre blanc', ingredients: [butter] };
    const none = { weightGrams: 0, kcal: 0, proteinG: 0, carbG: 0, fatG: 0 };
    const store = TestBed.inject(RecipeEditorStore);
    store.recipeId.set('r1');
    store.versions.set([
      {
        recipeId: 'r1',
        versionNumber: 3,
        savedAt: '',
        draft,
        nutritionPerPortion: none,
        nutritionTotal: none,
      },
    ]);
    store.viewingVersionNumber.set(3);
    store.draft.set(draft);
    fixture.detectChanges();

    expect(saveButton(fixture).textContent?.trim()).toBe('Saved');
    expect(saveButton(fixture).getAttribute('aria-label')).toBe('No changes since version 3');

    saveButton(fixture).click();
    await fixture.whenStable();

    expect(saveVersion).not.toHaveBeenCalled();
    expect(
      TestBed.inject(KitchenToastStore)
        .toasts()
        .map((toast) => toast.message),
    ).toEqual(['No changes since version 3']);

    store.updateDraft({ notes: 'Plus de citron' });
    fixture.detectChanges();
    expect(saveButton(fixture).textContent?.trim()).toBe('Save');
  });
});
