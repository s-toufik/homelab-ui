import { CardCatalog, type CardSpec, type FieldSpec } from './card-catalog';
import { bodyOf, cardSubtitle, cardTitle, sanitizeGraph, workflowName } from './workflow';

function field(name: string, required: boolean): FieldSpec {
  return {
    name,
    label: name.toUpperCase(),
    type: 'text',
    required,
    default: null,
    choices: [],
    minimum: null,
    maximum: null,
    pair: null,
    help: '',
    shownWhen: null,
  };
}

const HTTP: CardSpec = {
  kind: 'http',
  label: 'HTTP call',
  description: 'Calls a URL',
  category: 'Actions',
  color: 'blue',
  inputs: ['in'],
  outputs: ['out'],
  fields: [field('method', false), field('url', true)],
  creatable: true,
  container: false,
};

describe('workflow', () => {
  it('keeps the cards and connections it can read, with the default port', () => {
    const graph = sanitizeGraph({
      cards: [
        { id: 'a', x: 1, y: 2, config: { kind: 'http' } },
        { id: 'b', config: { kind: 'output' } },
        { id: 'c' },
      ],
      connections: [
        { id: 'k1', fromId: 'a', toId: 'b' },
        { id: 'k2', fromId: 'a', toId: 'c', fromPort: 'true' },
      ],
    });

    expect(graph.cards.map((card) => [card.id, card.x, card.y])).toEqual([
      ['a', 1, 2],
      ['b', 0, 0],
    ]);
    expect(graph.connections).toEqual([{ id: 'k1', fromId: 'a', toId: 'b', fromPort: 'out' }]);
  });

  it('reads a container body and names a card by its label, its name or its kind', () => {
    const config = {
      kind: 'group',
      name: 'Fetch all',
      cards: [],
      connections: [],
      inputIds: ['x'],
    };

    expect(bodyOf(config)).toEqual({ cards: [], connections: [], inputIds: ['x'], outputIds: [] });
    expect(bodyOf({ kind: 'http' })).toBeNull();
    expect(cardTitle({ config }, null)).toBe('group');
    expect(cardTitle({ label: ' Mine ', config }, null)).toBe('Mine');
    expect(workflowName('   ')).toBe('Untitled workflow');
  });

  it('sums a card up by its first filled field, required ones first', () => {
    const catalog = new CardCatalog([HTTP]);

    expect(
      cardSubtitle({ config: { kind: 'http', method: 'GET', url: ' https://x ' } }, catalog),
    ).toBe('URL: https://x');
    expect(cardSubtitle({ config: { kind: 'http', method: 'GET' } }, catalog)).toBe('METHOD: GET');
    expect(cardSubtitle({ config: { kind: 'http' } }, catalog)).toBe('Calls a URL');
    expect(cardSubtitle({ config: { kind: 'group', cards: [] } }, catalog)).toBe('0 cards inside');
  });
});
