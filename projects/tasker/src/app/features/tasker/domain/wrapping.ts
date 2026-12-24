import { DEFAULT_PORT, type CardConfig } from './card-catalog';
import { bodyOf, type WorkflowCard, type WorkflowConnection, type WorkflowGraph } from './workflow';

export interface WrappedGraph extends WorkflowGraph {
  readonly containerId: string;
}

export type FirstPort = (kind: string) => string;

export function wrapCards(
  graph: WorkflowGraph,
  ids: readonly string[],
  container: CardConfig,
  newId: () => string,
): WrappedGraph | null {
  const selected = new Set(ids.filter((id) => graph.cards.some((card) => card.id === id)));
  if (selected.size === 0) return null;

  const members = graph.cards.filter((card) => selected.has(card.id));
  const originX = Math.min(...members.map((card) => card.x));
  const originY = Math.min(...members.map((card) => card.y));
  const inner = members.map((card) => ({ ...card, x: card.x - originX, y: card.y - originY }));

  const inside = (id: string) => selected.has(id);
  const internal = graph.connections.filter((c) => inside(c.fromId) && inside(c.toId));
  const incoming = graph.connections.filter((c) => !inside(c.fromId) && inside(c.toId));
  const outgoing = graph.connections.filter((c) => inside(c.fromId) && !inside(c.toId));
  const untouched = graph.connections.filter((c) => !inside(c.fromId) && !inside(c.toId));

  const body = { cards: inner, connections: internal };
  const inputIds = unique(incoming.map((c) => c.toId));
  const outputIds = unique(outgoing.map((c) => c.fromId));
  const containerId = newId();
  const config: CardConfig = {
    ...container,
    cards: inner,
    connections: internal,
    inputIds: inputIds.length ? inputIds : entryIds(body),
    outputIds: outputIds.length ? outputIds : exitIds(body),
  };

  const feeders = uniqueBy(incoming, (c) => `${c.fromId}\u0000${c.fromPort}`);
  const rewired: WorkflowConnection[] = [
    ...feeders.map((c) => ({
      id: newId(),
      fromId: c.fromId,
      toId: containerId,
      fromPort: c.fromPort,
    })),
    ...unique(outgoing.map((c) => c.toId)).map((toId) => ({
      id: newId(),
      fromId: containerId,
      toId,
      fromPort: DEFAULT_PORT,
    })),
  ];

  return {
    containerId,
    cards: [
      ...graph.cards.filter((card) => !selected.has(card.id)),
      { id: containerId, x: originX, y: originY, config },
    ],
    connections: [...untouched, ...rewired],
  };
}

export function unwrapCard(
  graph: WorkflowGraph,
  containerId: string,
  newId: () => string,
  firstPort: FirstPort,
): WorkflowGraph | null {
  const container = graph.cards.find((card) => card.id === containerId);
  const body = container ? bodyOf(container.config) : null;
  if (!container || !body) return null;

  const idMap = new Map(body.cards.map((card) => [card.id, newId()]));
  const mapId = (id: string) => idMap.get(id)!;
  const known = (id: string) => idMap.has(id);
  const kindOf = new Map(body.cards.map((card) => [card.id, card.config.kind]));

  const cards: WorkflowCard[] = body.cards.map((card) => ({
    ...card,
    id: mapId(card.id),
    x: container.x + card.x,
    y: container.y + card.y,
  }));
  const inner: WorkflowConnection[] = body.connections
    .filter((c) => known(c.fromId) && known(c.toId))
    .map((c) => ({ ...c, id: newId(), fromId: mapId(c.fromId), toId: mapId(c.toId) }));

  const inputs = body.inputIds.filter(known);
  const outputs = body.outputIds.filter(known);
  const incoming = graph.connections.filter((c) => c.toId === containerId);
  const outgoing = graph.connections.filter((c) => c.fromId === containerId);
  const others = graph.connections.filter(
    (c) => c.toId !== containerId && c.fromId !== containerId,
  );

  const rewired: WorkflowConnection[] = [
    ...incoming.flatMap((c) =>
      inputs.map((id) => ({
        id: newId(),
        fromId: c.fromId,
        toId: mapId(id),
        fromPort: c.fromPort,
      })),
    ),
    ...outgoing.flatMap((c) =>
      outputs.map((id) => ({
        id: newId(),
        fromId: mapId(id),
        toId: c.toId,
        fromPort: firstPort(kindOf.get(id)!),
      })),
    ),
  ];

  return {
    cards: [...graph.cards.filter((card) => card.id !== containerId), ...cards],
    connections: [...others, ...inner, ...rewired],
  };
}

export function entryIds(graph: WorkflowGraph): string[] {
  return graph.cards
    .filter((card) => !graph.connections.some((c) => c.toId === card.id))
    .map((card) => card.id);
}

export function exitIds(graph: WorkflowGraph): string[] {
  return graph.cards
    .filter((card) => !graph.connections.some((c) => c.fromId === card.id))
    .map((card) => card.id);
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}

function uniqueBy<T>(items: readonly T[], key: (item: T) => string): T[] {
  const seen = new Map<string, T>();
  for (const item of items) if (!seen.has(key(item))) seen.set(key(item), item);
  return [...seen.values()];
}
