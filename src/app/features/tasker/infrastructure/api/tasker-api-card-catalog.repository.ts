import { Injectable, inject } from '@angular/core';
import {
  CardCatalog,
  FIELD_TYPES,
  type CardSpec,
  type FieldSpec,
  type FieldType,
} from '../../domain/card-catalog';
import type { CardCatalogRepository } from '../../domain/repositories';
import { TaskerApi } from './tasker-api';

interface FieldRow {
  readonly name: string;
  readonly label: string;
  readonly type: string;
  readonly required: boolean;
  readonly default?: unknown;
  readonly choices: readonly string[];
  readonly minimum?: number | null;
  readonly maximum?: number | null;
  readonly pair?: readonly string[] | null;
  readonly help?: string;
  readonly shown_when?: { readonly field: string; readonly equals: string } | null;
}

interface CardRow {
  readonly kind: string;
  readonly label: string;
  readonly description: string;
  readonly category: string;
  readonly color: string;
  readonly inputs: readonly string[];
  readonly outputs: readonly string[];
  readonly fields: readonly FieldRow[];
  readonly creatable: boolean;
  readonly container: boolean;
}

interface CatalogRow {
  readonly cards: readonly CardRow[];
}

@Injectable({ providedIn: 'root' })
export class TaskerApiCardCatalogRepository implements CardCatalogRepository {
  private readonly api = inject(TaskerApi);

  async load(): Promise<CardCatalog> {
    const { cards } = await this.api.get<CatalogRow>('/cards');
    return new CardCatalog(cards.map(toSpec));
  }
}

function toSpec(row: CardRow): CardSpec {
  return {
    kind: row.kind,
    label: row.label,
    description: row.description,
    category: row.category,
    color: row.color,
    inputs: row.inputs,
    outputs: row.outputs,
    fields: row.fields.map(toField),
    creatable: row.creatable,
    container: row.container,
  };
}

function toField(row: FieldRow): FieldSpec {
  return {
    name: row.name,
    label: row.label,
    type: fieldType(row.type),
    required: row.required,
    default: row.default ?? null,
    choices: row.choices,
    minimum: row.minimum ?? null,
    maximum: row.maximum ?? null,
    pair: row.pair?.length === 2 ? [row.pair[0], row.pair[1]] : null,
    help: row.help ?? '',
    shownWhen: row.shown_when ?? null,
  };
}

function fieldType(type: string): FieldType {
  return FIELD_TYPES.includes(type as FieldType) ? (type as FieldType) : 'text';
}
