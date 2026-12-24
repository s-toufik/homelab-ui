import { CardCatalog, type CardSpec, type FieldSpec } from './card-catalog';

function field(name: string, patch: Partial<FieldSpec> = {}): FieldSpec {
  return {
    name,
    label: name,
    type: 'text',
    required: false,
    default: null,
    choices: [],
    minimum: null,
    maximum: null,
    pair: null,
    help: '',
    shownWhen: null,
    ...patch,
  };
}

function spec(kind: string, patch: Partial<CardSpec> = {}): CardSpec {
  return {
    kind,
    label: kind,
    description: '',
    category: 'call',
    color: 'blue',
    inputs: ['in'],
    outputs: ['out'],
    fields: [],
    creatable: true,
    container: false,
    ...patch,
  };
}

const catalog = new CardCatalog([
  spec('trigger', {
    category: 'start',
    inputs: [],
    fields: [
      field('start', { type: 'choice', default: 'manual', choices: ['manual', 'schedule'] }),
      field('cron', {
        type: 'cron',
        default: '0 7 * * *',
        shownWhen: { field: 'start', equals: 'schedule' },
      }),
    ],
  }),
  spec('http', {
    fields: [
      field('url', { type: 'template' }),
      field('headers', { type: 'pairs', pair: ['key', 'value'] }),
    ],
  }),
  spec('condition', { category: 'logic', outputs: ['true', 'false'] }),
  spec('for_each', { category: 'structure', container: true }),
  spec('group', { category: 'structure', container: true, creatable: false }),
]);

describe('CardCatalog', () => {
  it('offers the creatable cards by category, and the containers apart', () => {
    expect(
      catalog.palette().map((category) => [category.name, category.cards.map((c) => c.kind)]),
    ).toEqual([
      ['start', ['trigger']],
      ['call', ['http']],
      ['logic', ['condition']],
    ]);
    expect(catalog.containers().map((container) => container.kind)).toEqual(['for_each', 'group']);
  });

  it('starts a card from its defaults', () => {
    expect(catalog.defaultConfig('trigger')).toEqual({
      kind: 'trigger',
      start: 'manual',
      cron: '0 7 * * *',
    });
    expect(catalog.defaultConfig('http')).toEqual({ kind: 'http', headers: [] });
  });

  it('shows a field only while its condition holds', () => {
    const names = (start: string) =>
      catalog.visibleFields({ kind: 'trigger', start }).map((visible) => visible.name);

    expect(names('manual')).toEqual(['start']);
    expect(names('schedule')).toEqual(['start', 'cron']);
  });

  it('gives a kind it does not know one input and one output', () => {
    expect([catalog.inputs('legacy'), catalog.outputs('legacy')]).toEqual([['in'], ['out']]);
    expect(catalog.outputs('condition')).toEqual(['true', 'false']);
  });
});
