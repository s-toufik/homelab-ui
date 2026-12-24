export const FIELD_TYPES = [
  'text',
  'template',
  'long_template',
  'code',
  'number',
  'boolean',
  'choice',
  'pairs',
  'path',
  'cron',
  'timezone',
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export interface FieldCondition {
  readonly field: string;
  readonly equals: string;
}

export interface FieldSpec {
  readonly name: string;
  readonly label: string;
  readonly type: FieldType;
  readonly required: boolean;
  readonly default: unknown;
  readonly choices: readonly string[];
  readonly minimum: number | null;
  readonly maximum: number | null;
  readonly pair: readonly [string, string] | null;
  readonly help: string;
  readonly shownWhen: FieldCondition | null;
}

export interface CardSpec {
  readonly kind: string;
  readonly label: string;
  readonly description: string;
  readonly category: string;
  readonly color: string;
  readonly inputs: readonly string[];
  readonly outputs: readonly string[];
  readonly fields: readonly FieldSpec[];
  readonly creatable: boolean;
  readonly container: boolean;
}

export type CardConfig = { readonly kind: string } & Readonly<Record<string, unknown>>;

export interface CardCategory {
  readonly name: string;
  readonly cards: readonly CardSpec[];
}

export const INPUT_PORT = 'in';
export const DEFAULT_PORT = 'out';

const FALLBACK_INPUTS: readonly string[] = [INPUT_PORT];
const FALLBACK_OUTPUTS: readonly string[] = [DEFAULT_PORT];

export class CardCatalog {
  private readonly byKind: ReadonlyMap<string, CardSpec>;

  constructor(readonly specs: readonly CardSpec[]) {
    this.byKind = new Map(specs.map((spec) => [spec.kind, spec]));
  }

  spec(kind: string): CardSpec | null {
    return this.byKind.get(kind) ?? null;
  }

  palette(): CardCategory[] {
    const categories = new Map<string, CardSpec[]>();
    for (const spec of this.specs) {
      if (!spec.creatable || spec.container) continue;
      categories.set(spec.category, [...(categories.get(spec.category) ?? []), spec]);
    }
    return [...categories].map(([name, cards]) => ({ name, cards }));
  }

  containers(): CardSpec[] {
    return this.specs.filter((spec) => spec.container);
  }

  inputs(kind: string): readonly string[] {
    return this.spec(kind)?.inputs ?? FALLBACK_INPUTS;
  }

  outputs(kind: string): readonly string[] {
    return this.spec(kind)?.outputs ?? FALLBACK_OUTPUTS;
  }

  defaultConfig(kind: string): CardConfig {
    const fields = this.spec(kind)?.fields ?? [];
    const values = Object.fromEntries(
      fields
        .map((field) => [field.name, initialValue(field)] as const)
        .filter(([, value]) => value !== undefined),
    );
    return { ...values, kind };
  }

  visibleFields(config: CardConfig): FieldSpec[] {
    return (this.spec(config.kind)?.fields ?? []).filter(
      (field) =>
        field.shownWhen === null ||
        String(config[field.shownWhen.field]) === field.shownWhen.equals,
    );
  }
}

function initialValue(field: FieldSpec): unknown {
  if (field.default !== null && field.default !== undefined) return field.default;
  if (field.type === 'pairs') return [];
  if (field.type === 'boolean') return false;
  return undefined;
}
