import { Component, computed, inject } from '@angular/core';
import { KitchenToastStore } from '../../application/kitchen-toast.store';
import { RecipeEditorStore } from '../../application/recipe-editor.store';
import { RecipeListStore } from '../../application/recipe-list.store';

@Component({
  selector: 'app-version-history',
  imports: [],
  templateUrl: './version-history.html',
  styleUrl: './version-history.scss',
})
export class VersionHistory {
  protected readonly store = inject(RecipeEditorStore);
  private readonly list = inject(RecipeListStore);
  private readonly toast = inject(KitchenToastStore);

  /** A saved recipe with nothing new to save: the button reads Saved and sends nothing. */
  protected readonly clean = computed(() => !this.store.isNew() && !this.store.hasChanges());
  protected readonly label = computed(() =>
    this.store.state() === 'saving'
      ? 'Saving…'
      : this.store.isNew()
        ? 'Create'
        : this.clean()
          ? 'Saved'
          : 'Save',
  );
  protected readonly description = computed(() =>
    this.store.state() === 'saving'
      ? 'Saving…'
      : this.store.isNew()
        ? 'Create recipe'
        : this.clean()
          ? this.unchanged()
          : 'Save version',
  );

  protected async save(): Promise<void> {
    const result = await this.store.save();
    if (result === 'invalid') {
      this.toast.show(this.store.problem() ?? "This recipe can't be saved yet");
    } else if (result === 'unchanged') {
      this.toast.show(this.unchanged());
    } else if (result === 'created' || result === 'saved') {
      await this.list.load();
      this.toast.show(result === 'created' ? 'Recipe created' : 'Saved as a new version');
    }
  }

  private unchanged(): string {
    return `No changes since version ${this.store.latestVersionNumber()}`;
  }
}
