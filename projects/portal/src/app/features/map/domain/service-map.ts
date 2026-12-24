export const NODE_KINDS = ['ui', 'app', 'agent', 'tool', 'data', 'platform'] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

export const KIND_LABELS: Readonly<Record<NodeKind, string>> = {
  ui: 'UIs',
  app: 'Apps',
  agent: 'Agents',
  tool: 'Tools',
  data: 'Data',
  platform: 'Platform',
};

export interface MapNode {
  readonly id: string;
  readonly label: string;
  readonly kind: NodeKind;
  readonly description: string;
}

export interface MapEdge {
  readonly from: string;
  readonly to: string;
  readonly label: string;
}

export interface ServiceMap {
  readonly nodes: readonly MapNode[];
  readonly edges: readonly MapEdge[];
}

export interface Neighbours {
  readonly calls: readonly { readonly node: MapNode; readonly label: string }[];
  readonly calledBy: readonly { readonly node: MapNode; readonly label: string }[];
}

export function parseServiceMap(body: unknown): ServiceMap {
  const { nodes, edges } = (body ?? {}) as Record<string, unknown>;
  if (!Array.isArray(nodes) || !Array.isArray(edges)) {
    throw new Error('The map needs a list of nodes and a list of edges');
  }
  const parsed = nodes.map(parseNode);
  const ids = new Set<string>();
  for (const node of parsed) {
    if (ids.has(node.id)) throw new Error(`The map has two nodes named ${node.id}`);
    ids.add(node.id);
  }
  return { nodes: parsed, edges: edges.map((edge, index) => parseEdge(edge, index, ids)) };
}

function parseNode(entry: unknown, index: number): MapNode {
  const { id, label, kind, description } = (entry ?? {}) as Record<string, unknown>;
  if (!isText(id) || !isText(label))
    throw new Error(`Map node ${index + 1} needs an id and a label`);
  if (!NODE_KINDS.includes(kind as NodeKind)) {
    throw new Error(`Map node ${id} has an unknown kind: ${String(kind)}`);
  }
  return { id, label, kind: kind as NodeKind, description: isText(description) ? description : '' };
}

function parseEdge(entry: unknown, index: number, ids: ReadonlySet<string>): MapEdge {
  const { from, to, label } = (entry ?? {}) as Record<string, unknown>;
  if (!isText(from) || !isText(to)) throw new Error(`Map edge ${index + 1} needs a from and a to`);
  for (const end of [from, to]) {
    if (!ids.has(end)) throw new Error(`Map edge ${from} → ${to} names an unknown node: ${end}`);
  }
  return { from, to, label: isText(label) ? label : '' };
}

export function neighbours(map: ServiceMap, id: string): Neighbours {
  const node = (other: string) => map.nodes.find((candidate) => candidate.id === other)!;
  return {
    calls: map.edges
      .filter((edge) => edge.from === id)
      .map((edge) => ({ node: node(edge.to), label: edge.label })),
    calledBy: map.edges
      .filter((edge) => edge.to === id)
      .map((edge) => ({ node: node(edge.from), label: edge.label })),
  };
}

export function connected(map: ServiceMap, id: string): ReadonlySet<string> {
  const ids = new Set([id]);
  for (const edge of map.edges) {
    if (edge.from === id) ids.add(edge.to);
    if (edge.to === id) ids.add(edge.from);
  }
  return ids;
}

export function byKind(map: ServiceMap): { kind: NodeKind; nodes: MapNode[] }[] {
  return NODE_KINDS.map((kind) => ({
    kind,
    nodes: map.nodes.filter((node) => node.kind === kind),
  })).filter((column) => column.nodes.length > 0);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}
