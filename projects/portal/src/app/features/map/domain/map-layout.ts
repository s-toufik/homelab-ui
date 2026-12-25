import {
  BOTTOM_LANE,
  lanes,
  members,
  type MapEdge,
  type MapNode,
  type NodeKind,
  type ServiceMap,
} from './service-map';

export const NODE_WIDTH = 176;
export const NODE_HEIGHT = 36;
export const INDENT = 14;
const COLUMN_GAP = 96;
const ROW_GAP = 14;
const HEAD = 44;
const PAD = 16;
const FRAME = 8;
const BAND_GAP = 48;

export type Band = 'top' | 'bottom';

export interface PlacedNode {
  readonly node: MapNode;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly band: Band;
  readonly column: number;
}

export interface PlacedLane {
  readonly kind: NodeKind;
  readonly x: number;
  readonly y: number;
  readonly band: Band;
}

export interface PlacedGroup {
  readonly node: MapNode;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PlacedEdge {
  readonly edge: MapEdge;
  readonly path: string;
  readonly labelX: number;
  readonly labelY: number;
}

export interface MapLayout {
  readonly width: number;
  readonly height: number;
  readonly divider: number | null;
  readonly lanes: readonly PlacedLane[];
  readonly groups: readonly PlacedGroup[];
  readonly nodes: readonly PlacedNode[];
  readonly edges: readonly PlacedEdge[];
}

interface Slot {
  readonly node: MapNode;
  readonly member: boolean;
  readonly opens: boolean;
  readonly closes: boolean;
}

export function layoutMap(map: ServiceMap): MapLayout {
  const all = lanes(map);
  const top = all.filter((lane) => lane.kind !== BOTTOM_LANE);
  const bottom = all.find((lane) => lane.kind === BOTTOM_LANE);
  const placed = new Map<string, PlacedNode>();
  const groups: PlacedGroup[] = [];
  const placedLanes: PlacedLane[] = [];

  const columns = top.map((lane) => slots(map, lane.nodes));
  const topHeight = Math.max(0, ...columns.map(height));
  columns.forEach((column, index) => {
    const x = columnX(index);
    placedLanes.push({ kind: top[index].kind, x: x + NODE_WIDTH / 2, y: PAD + 14, band: 'top' });
    place(column, x, PAD + HEAD + (topHeight - height(column)) / 2, 'top', index, placed, groups);
  });

  let bandTop = PAD + HEAD + topHeight;
  let divider: number | null = null;
  let stageCount = 0;
  if (bottom) {
    if (top.length > 0) {
      divider = bandTop + BAND_GAP / 2;
      bandTop += BAND_GAP;
    } else {
      bandTop = PAD;
    }
    const stages = stagesOf(bottom.nodes, map.edges).map((stage) => slots(map, stage));
    stageCount = stages.length;
    const tallest = Math.max(0, ...stages.map(height));
    placedLanes.push({ kind: bottom.kind, x: PAD, y: bandTop + 14, band: 'bottom' });
    stages.forEach((stage, index) => {
      const y = bandTop + HEAD + (tallest - height(stage)) / 2;
      place(stage, columnX(index), y, 'bottom', index, placed, groups);
    });
    bandTop += HEAD + tallest;
  }

  const count = Math.max(top.length, stageCount);
  return {
    width: PAD * 2 + count * NODE_WIDTH + Math.max(0, count - 1) * COLUMN_GAP,
    height: bandTop + PAD,
    divider,
    lanes: placedLanes,
    groups,
    nodes: [...placed.values()],
    edges: map.edges.map((edge) => ({
      edge,
      ...route(placed.get(edge.from)!, placed.get(edge.to)!),
    })),
  };
}

function columnX(index: number): number {
  return PAD + index * (NODE_WIDTH + COLUMN_GAP);
}

function slots(map: ServiceMap, nodes: readonly MapNode[]): Slot[] {
  const inLane = new Set(nodes.map((node) => node.id));
  const result: Slot[] = [];
  for (const node of nodes) {
    if (node.group !== null && inLane.has(node.group)) continue;
    const inside = members(map, node.id).filter((member) => inLane.has(member.id));
    result.push({ node, member: false, opens: inside.length > 0, closes: false });
    inside.forEach((member, index) =>
      result.push({
        node: member,
        member: true,
        opens: false,
        closes: index === inside.length - 1,
      }),
    );
  }
  return result;
}

function height(column: readonly Slot[]): number {
  if (column.length === 0) return 0;
  const frames = column.filter((slot) => slot.opens).length * FRAME * 3;
  return column.length * (NODE_HEIGHT + ROW_GAP) - ROW_GAP + frames;
}

function place(
  column: readonly Slot[],
  x: number,
  top: number,
  band: Band,
  index: number,
  placed: Map<string, PlacedNode>,
  groups: PlacedGroup[],
): void {
  let y = top;
  let frameTop = 0;
  let frameNode: MapNode | null = null;
  for (const slot of column) {
    if (slot.opens) {
      y += FRAME;
      frameTop = y - FRAME;
      frameNode = slot.node;
    }
    const indent = slot.member ? INDENT : 0;
    placed.set(slot.node.id, {
      node: slot.node,
      x: x + indent,
      y,
      width: NODE_WIDTH - indent,
      height: NODE_HEIGHT,
      band,
      column: index,
    });
    y += NODE_HEIGHT;
    if (slot.closes && frameNode) {
      groups.push({
        node: frameNode,
        x: x - FRAME,
        y: frameTop,
        width: NODE_WIDTH + FRAME * 2,
        height: y + FRAME - frameTop,
      });
      y += FRAME * 2;
      frameNode = null;
    }
    y += ROW_GAP;
  }
}

function stagesOf(nodes: readonly MapNode[], edges: readonly MapEdge[]): MapNode[][] {
  const ids = new Set(nodes.map((node) => node.id));
  const inner = edges.filter(
    (edge) => ids.has(edge.from) && ids.has(edge.to) && edge.from !== edge.to,
  );
  const depth = new Map(nodes.map((node) => [node.id, 0]));
  for (let round = 0; round < nodes.length; round++) {
    let moved = false;
    for (const edge of inner) {
      const next = depth.get(edge.from)! + 1;
      if (next > depth.get(edge.to)! && next < nodes.length) {
        depth.set(edge.to, next);
        moved = true;
      }
    }
    if (!moved) break;
  }
  const stages = new Map<number, MapNode[]>();
  for (const node of nodes) {
    const stage = depth.get(node.id)!;
    stages.set(stage, [...(stages.get(stage) ?? []), node]);
  }
  return [...stages.entries()].sort(([a], [b]) => a - b).map(([, stage]) => stage);
}

function route(from: PlacedNode, to: PlacedNode): Omit<PlacedEdge, 'edge'> {
  if (from.band !== to.band) return vertical(from, to);
  const fromMiddle = from.y + from.height / 2;
  const toMiddle = to.y + to.height / 2;
  if (from.column === to.column) {
    const x = Math.max(from.x + from.width, to.x + to.width);
    const bend = 36 + Math.abs(toMiddle - fromMiddle) * 0.15;
    return curve([x, fromMiddle], [x + bend, fromMiddle], [x + bend, toMiddle], [x, toMiddle]);
  }
  const forward = from.column < to.column;
  const startX = forward ? from.x + from.width : from.x;
  const endX = forward ? to.x : to.x + to.width;
  const bend = Math.max(40, Math.abs(endX - startX) / 2);
  const out = forward ? bend : -bend;
  return curve(
    [startX, fromMiddle],
    [startX + out, fromMiddle],
    [endX - out, toMiddle],
    [endX, toMiddle],
  );
}

function vertical(from: PlacedNode, to: PlacedNode): Omit<PlacedEdge, 'edge'> {
  const down = from.y < to.y;
  const startX = from.x + from.width / 2;
  const endX = to.x + to.width / 2;
  const startY = down ? from.y + from.height : from.y;
  const endY = down ? to.y : to.y + to.height;
  const bend = Math.max(40, Math.abs(endY - startY) / 2);
  const out = down ? bend : -bend;
  return curve([startX, startY], [startX, startY + out], [endX, endY - out], [endX, endY]);
}

type Point = readonly [number, number];

function curve(start: Point, first: Point, second: Point, end: Point): Omit<PlacedEdge, 'edge'> {
  const at = (axis: 0 | 1) => (start[axis] + 3 * first[axis] + 3 * second[axis] + end[axis]) / 8;
  return {
    path: `M ${start[0]} ${start[1]} C ${first[0]} ${first[1]}, ${second[0]} ${second[1]}, ${end[0]} ${end[1]}`,
    labelX: at(0),
    labelY: at(1),
  };
}
