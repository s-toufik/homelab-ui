import type { MapEdge, MapNode, NodeKind, ServiceMap } from './service-map';
import { byKind } from './service-map';

export const NODE_WIDTH = 168;
export const NODE_HEIGHT = 40;
const COLUMN_GAP = 92;
const ROW_GAP = 18;
const HEAD = 44;
const PAD = 16;

export interface PlacedNode {
  readonly node: MapNode;
  readonly x: number;
  readonly y: number;
}

export interface PlacedColumn {
  readonly kind: NodeKind;
  readonly x: number;
}

export interface PlacedEdge {
  readonly edge: MapEdge;
  readonly path: string;
}

export interface MapLayout {
  readonly width: number;
  readonly height: number;
  readonly columns: readonly PlacedColumn[];
  readonly nodes: readonly PlacedNode[];
  readonly edges: readonly PlacedEdge[];
}

export function layoutMap(map: ServiceMap): MapLayout {
  const columns = byKind(map);
  const tallest = Math.max(0, ...columns.map((column) => column.nodes.length));
  const height = HEAD + tallest * (NODE_HEIGHT + ROW_GAP) - ROW_GAP + PAD * 2;
  const placed = new Map<string, PlacedNode>();
  const placedColumns = columns.map((column, index) => {
    const x = PAD + index * (NODE_WIDTH + COLUMN_GAP);
    const offset = ((tallest - column.nodes.length) * (NODE_HEIGHT + ROW_GAP)) / 2;
    column.nodes.forEach((node, row) => {
      placed.set(node.id, { node, x, y: PAD + HEAD + offset + row * (NODE_HEIGHT + ROW_GAP) });
    });
    return { kind: column.kind, x };
  });
  const width =
    PAD * 2 + columns.length * NODE_WIDTH + Math.max(0, columns.length - 1) * COLUMN_GAP;
  return {
    width,
    height,
    columns: placedColumns,
    nodes: [...placed.values()],
    edges: map.edges.map((edge) => ({
      edge,
      path: curve(placed.get(edge.from)!, placed.get(edge.to)!),
    })),
  };
}

function curve(from: PlacedNode, to: PlacedNode): string {
  const fromMiddle = from.y + NODE_HEIGHT / 2;
  const toMiddle = to.y + NODE_HEIGHT / 2;
  if (from.x === to.x) {
    const x = from.x + NODE_WIDTH;
    const bend = 36 + Math.abs(toMiddle - fromMiddle) * 0.15;
    return `M ${x} ${fromMiddle} C ${x + bend} ${fromMiddle}, ${x + bend} ${toMiddle}, ${x} ${toMiddle}`;
  }
  const forward = from.x < to.x;
  const startX = forward ? from.x + NODE_WIDTH : from.x;
  const endX = forward ? to.x : to.x + NODE_WIDTH;
  const bend = Math.max(40, Math.abs(endX - startX) / 2);
  const out = forward ? bend : -bend;
  return `M ${startX} ${fromMiddle} C ${startX + out} ${fromMiddle}, ${endX - out} ${toMiddle}, ${endX} ${toMiddle}`;
}
