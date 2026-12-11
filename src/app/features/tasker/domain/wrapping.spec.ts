import { unwrapCard, wrapCards } from './wrapping';
import type { WorkflowCard, WorkflowGraph } from './workflow';

function card(id: string, x: number, y: number, kind = 'code'): WorkflowCard {
  return { id, x, y, config: { kind, script: `result = '${id}'` } };
}

function ids(): () => string {
  let next = 0;
  return () => `id${++next}`;
}

const graph: WorkflowGraph = {
  cards: [
    card('start', 0, 0, 'condition'),
    card('a', 300, 100),
    card('b', 600, 120),
    card('end', 900, 0),
  ],
  connections: [
    { id: 'c1', fromId: 'start', toId: 'a', fromPort: 'true' },
    { id: 'c2', fromId: 'a', toId: 'b', fromPort: 'out' },
    { id: 'c3', fromId: 'b', toId: 'end', fromPort: 'out' },
  ],
};

describe('wrapping', () => {
  it('folds the selection into one container and keeps the feeding port', () => {
    const wrapped = wrapCards(
      graph,
      ['a', 'b'],
      { kind: 'for_each', name: 'Each', items: 'rows' },
      ids(),
    )!;
    const container = wrapped.cards.find((candidate) => candidate.id === wrapped.containerId)!;

    expect(wrapped.cards.map((candidate) => candidate.id)).toEqual(['start', 'end', 'id1']);
    expect(container).toMatchObject({ x: 300, y: 100 });
    expect(container.config).toMatchObject({
      kind: 'for_each',
      name: 'Each',
      items: 'rows',
      inputIds: ['a'],
      outputIds: ['b'],
    });
    expect(wrapped.connections).toEqual([
      { id: 'id2', fromId: 'start', toId: 'id1', fromPort: 'true' },
      { id: 'id3', fromId: 'id1', toId: 'end', fromPort: 'out' },
    ]);
  });

  it('unfolds a container back onto the canvas through each card first port', () => {
    const wrapped = wrapCards(graph, ['start', 'a'], { kind: 'group', name: 'Pair' }, ids())!;
    const unwrapped = unwrapCard(wrapped, wrapped.containerId, ids(), (kind) =>
      kind === 'condition' ? 'true' : 'out',
    )!;

    expect(unwrapped.cards.map((candidate) => candidate.config.kind).sort()).toEqual([
      'code',
      'code',
      'code',
      'condition',
    ]);
    expect(unwrapped.connections.map((c) => c.fromPort).sort()).toEqual(['out', 'out', 'true']);
  });

  it('ignores a card that holds no cards', () => {
    expect(unwrapCard(graph, 'a', ids(), () => 'out')).toBeNull();
    expect(wrapCards(graph, ['missing'], { kind: 'group' }, ids())).toBeNull();
  });
});
