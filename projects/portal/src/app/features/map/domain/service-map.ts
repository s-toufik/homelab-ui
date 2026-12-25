export const NODE_KINDS = [
  'ui',
  'app',
  'agent',
  'tool',
  'data',
  'platform',
  'outside',
  'observability',
] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

export const KIND_LABELS: Readonly<Record<NodeKind, string>> = {
  ui: 'UIs',
  app: 'Apps',
  agent: 'Agents',
  tool: 'Gateways and tools',
  data: 'Data',
  platform: 'Platform',
  outside: 'Outside',
  observability: 'Observability',
};

export const BOTTOM_LANE: NodeKind = 'observability';

export const EDGE_KINDS = [
  'call',
  'data',
  'sign-in',
  'telemetry',
  'secret',
  'delivery',
  'runs',
] as const;
export type EdgeKind = (typeof EDGE_KINDS)[number];

export const EDGE_KIND_LABELS: Readonly<Record<EdgeKind, string>> = {
  call: 'Calls',
  data: 'Data',
  'sign-in': 'Sign-in',
  telemetry: 'Telemetry',
  secret: 'Secrets',
  delivery: 'Delivery',
  runs: 'Runs',
};

export const SHOWN_AT_FIRST: ReadonlySet<EdgeKind> = new Set<EdgeKind>(['call', 'data']);

export interface MapNode {
  readonly id: string;
  readonly label: string;
  readonly kind: NodeKind;
  readonly description: string;
  readonly namespace: string;
  readonly group: string | null;
}

export interface MapEdge {
  readonly from: string;
  readonly to: string;
  readonly label: string;
  readonly kind: EdgeKind;
}

export interface ServiceMap {
  readonly nodes: readonly MapNode[];
  readonly edges: readonly MapEdge[];
}

export interface Neighbour {
  readonly node: MapNode;
  readonly label: string;
  readonly kind: EdgeKind;
}

export interface Neighbours {
  readonly calls: readonly Neighbour[];
  readonly calledBy: readonly Neighbour[];
}

export interface Lane {
  readonly kind: NodeKind;
  readonly nodes: readonly MapNode[];
}

export function parseServiceMap(body: unknown): ServiceMap {
  const { nodes, edges } = (body ?? {}) as Record<string, unknown>;
  if (!Array.isArray(nodes) || !Array.isArray(edges)) {
    throw new Error('The map needs a list of nodes and a list of edges');
  }
  const parsed = nodes.map(parseNode);
  const byId = new Map<string, MapNode>();
  for (const node of parsed) {
    if (byId.has(node.id)) throw new Error(`The map has two nodes named ${node.id}`);
    byId.set(node.id, node);
  }
  for (const node of parsed) checkGroup(node, byId);
  return { nodes: parsed, edges: edges.map((edge, index) => parseEdge(edge, index, byId)) };
}

function parseNode(entry: unknown, index: number): MapNode {
  const { id, label, kind, description, namespace, group } = (entry ?? {}) as Record<
    string,
    unknown
  >;
  if (!isText(id) || !isText(label))
    throw new Error(`Map node ${index + 1} needs an id and a label`);
  if (!NODE_KINDS.includes(kind as NodeKind)) {
    throw new Error(`Map node ${id} has an unknown kind: ${String(kind)}`);
  }
  return {
    id,
    label,
    kind: kind as NodeKind,
    description: isText(description) ? description : '',
    namespace: isText(namespace) ? namespace : '',
    group: isText(group) ? group : null,
  };
}

function checkGroup(node: MapNode, byId: ReadonlyMap<string, MapNode>): void {
  if (node.group === null) return;
  const group = byId.get(node.group);
  if (!group) throw new Error(`Map node ${node.id} is in an unknown group: ${node.group}`);
  if (group.group !== null) throw new Error(`Map group ${group.id} is itself in a group`);
  if (group.kind !== node.kind) {
    throw new Error(`Map node ${node.id} is not of the kind of its group ${group.id}`);
  }
}

function parseEdge(entry: unknown, index: number, byId: ReadonlyMap<string, MapNode>): MapEdge {
  const { from, to, label, kind } = (entry ?? {}) as Record<string, unknown>;
  if (!isText(from) || !isText(to)) throw new Error(`Map edge ${index + 1} needs a from and a to`);
  for (const end of [from, to]) {
    if (!byId.has(end)) throw new Error(`Map edge ${from} → ${to} names an unknown node: ${end}`);
  }
  const edgeKind = kind ?? 'call';
  if (!EDGE_KINDS.includes(edgeKind as EdgeKind)) {
    throw new Error(`Map edge ${from} → ${to} has an unknown kind: ${String(kind)}`);
  }
  return { from, to, label: isText(label) ? label : '', kind: edgeKind as EdgeKind };
}

export function shownEdges(map: ServiceMap, shown: ReadonlySet<EdgeKind>): readonly MapEdge[] {
  return map.edges.filter((edge) => shown.has(edge.kind));
}

export function neighbours(
  map: ServiceMap,
  id: string,
  edges: readonly MapEdge[] = map.edges,
): Neighbours {
  const node = (other: string) => map.nodes.find((candidate) => candidate.id === other)!;
  return {
    calls: edges
      .filter((edge) => edge.from === id)
      .map((edge) => ({ node: node(edge.to), label: edge.label, kind: edge.kind })),
    calledBy: edges
      .filter((edge) => edge.to === id)
      .map((edge) => ({ node: node(edge.from), label: edge.label, kind: edge.kind })),
  };
}

export function hiddenKinds(
  map: ServiceMap,
  id: string,
  shown: ReadonlySet<EdgeKind>,
): readonly EdgeKind[] {
  const kinds = new Set(
    map.edges
      .filter((edge) => (edge.from === id || edge.to === id) && !shown.has(edge.kind))
      .map((edge) => edge.kind),
  );
  return EDGE_KINDS.filter((kind) => kinds.has(kind));
}

export function members(map: ServiceMap, id: string): readonly MapNode[] {
  return map.nodes.filter((node) => node.group === id);
}

export function connected(
  map: ServiceMap,
  id: string,
  edges: readonly MapEdge[] = map.edges,
): ReadonlySet<string> {
  const ids = new Set([id]);
  for (const node of members(map, id)) ids.add(node.id);
  for (const edge of edges) {
    if (edge.from === id) ids.add(edge.to);
    if (edge.to === id) ids.add(edge.from);
  }
  return ids;
}

export function matching(map: ServiceMap, query: string): ReadonlySet<string> | null {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  return new Set(
    map.nodes
      .filter((node) => {
        const text = [node.id, node.label, node.description, node.namespace]
          .join(' ')
          .toLowerCase();
        return words.every((word) => text.includes(word));
      })
      .map((node) => node.id),
  );
}

export function lanes(map: ServiceMap): Lane[] {
  return NODE_KINDS.map((kind) => ({
    kind,
    nodes: map.nodes.filter((node) => node.kind === kind),
  })).filter((lane) => lane.nodes.length > 0);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}
