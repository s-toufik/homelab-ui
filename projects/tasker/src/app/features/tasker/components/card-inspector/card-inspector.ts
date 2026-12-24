import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CardFavoritesStore } from '../../application/card-favorites.store';
import { WorkspaceStore } from '../../application/workspace.store';
import type { FieldSpec } from '../../domain/card-catalog';
import { cardTitle } from '../../domain/workflow';
import { CardField } from '../card-field/card-field';
import { MomentPipe } from '../moment/moment.pipe';
import { OutputPipe } from '../output/output.pipe';
import { StatusBadge } from '../status-badge/status-badge';

@Component({
  selector: 'app-card-inspector',
  imports: [FormsModule, CardField, MomentPipe, OutputPipe, StatusBadge],
  templateUrl: './card-inspector.html',
  styleUrl: './card-inspector.scss',
})
export class CardInspector {
  protected readonly workspace = inject(WorkspaceStore);
  protected readonly favorites = inject(CardFavoritesStore);
  protected readonly document = this.workspace.activeDocument;
  protected readonly card = computed(() => this.document()?.selectedCard() ?? null);
  protected readonly selectionCount = computed(() => this.document()?.selectedCards().length ?? 0);
  protected readonly spec = computed(() => {
    const card = this.card();
    return card ? (this.workspace.catalog()?.spec(card.config.kind) ?? null) : null;
  });
  protected readonly title = computed(() => {
    const card = this.card();
    return card ? cardTitle(card, this.spec()) : '';
  });
  protected readonly fields = computed(() => {
    const card = this.card();
    return card ? (this.workspace.catalog()?.visibleFields(card.config) ?? []) : [];
  });
  protected readonly containers = computed(() => this.workspace.catalog()?.containers() ?? []);

  protected readonly savingName = signal<string | null>(null);
  protected readonly containerKind = signal('group');
  protected readonly containerName = signal('Group');

  constructor() {
    effect(() => {
      this.card();
      this.selectionCount();
      this.savingName.set(null);
    });
  }

  protected setField(field: FieldSpec, value: unknown): void {
    const card = this.card();
    if (card) this.document()?.setField(card.id, field.name, value);
  }

  protected rename(label: string): void {
    const card = this.card();
    if (!card) return;
    if (this.spec()?.container) this.document()?.setField(card.id, 'name', label);
    else this.document()?.renameCard(card.id, label);
  }

  protected wrap(): void {
    const name = this.containerName().trim() || 'Group';
    this.workspace.wrapSelected(this.containerKind(), name);
  }

  protected startSaveFavorite(): void {
    this.savingName.set(this.title());
  }

  protected cancelSaveFavorite(): void {
    this.savingName.set(null);
  }

  protected async confirmSaveFavorite(): Promise<void> {
    const card = this.card();
    const name = this.savingName()?.trim();
    if (!card || !name) return;
    if (!(await this.favorites.add(name, card.config))) return;
    this.savingName.set(null);
  }
}
