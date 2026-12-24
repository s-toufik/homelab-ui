import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { FieldSpec } from '../../domain/card-catalog';
import {
  emptyPair,
  numberOf,
  pairsOf,
  textOf,
  withPair,
  type PairEntry,
} from '../../domain/field-value';

const TIMEZONES: readonly string[] = (() => {
  try {
    return Intl.supportedValuesOf('timeZone');
  } catch {
    return ['UTC'];
  }
})();

@Component({
  selector: 'app-card-field',
  imports: [FormsModule],
  templateUrl: './card-field.html',
  styleUrl: './card-field.scss',
})
export class CardField {
  readonly field = input.required<FieldSpec>();
  readonly value = input<unknown>(null);
  readonly changed = output<unknown>();

  protected readonly timezones = TIMEZONES;
  protected readonly text = computed(() => textOf(this.value()));
  protected readonly pairs = computed(() => pairsOf(this.value(), this.field()));
  protected readonly names = computed(() => this.field().pair ?? ['key', 'value']);

  protected setText(text: string): void {
    this.changed.emit(text === '' && !this.field().required ? null : text);
  }

  protected setNumber(text: string | number | null): void {
    this.changed.emit(numberOf(textOf(text)));
  }

  protected setChoice(choice: string): void {
    this.changed.emit(choice === '' ? null : choice);
  }

  protected setPair(index: number, name: string, text: string): void {
    this.changed.emit(withPair(this.pairs(), index, name, text));
  }

  protected addPair(): void {
    this.changed.emit([...this.pairs(), emptyPair(this.field())]);
  }

  protected removePair(index: number): void {
    this.changed.emit(this.pairs().filter((_, i) => i !== index));
  }

  protected trackPair(index: number, _entry: PairEntry): number {
    return index;
  }
}
