import { INDENT, NODE_HEIGHT, NODE_WIDTH, layoutMap } from './map-layout';
import { parseServiceMap } from './service-map';

const MAP = parseServiceMap({
  nodes: [
    { id: 'ui', label: 'UI', kind: 'ui' },
    { id: 'a', label: 'A', kind: 'app' },
    { id: 'b', label: 'B', kind: 'app' },
    { id: 'db', label: 'DB', kind: 'data' },
  ],
  edges: [
    { from: 'ui', to: 'a' },
    { from: 'a', to: 'b' },
    { from: 'db', to: 'a' },
  ],
});

const STACK = parseServiceMap({
  nodes: [
    { id: 'app', label: 'App', kind: 'app' },
    { id: 'postgres', label: 'PostgreSQL', kind: 'data' },
    { id: 'postgres/app', label: 'app', kind: 'data', group: 'postgres' },
    { id: 'postgres/other', label: 'other', kind: 'data', group: 'postgres' },
    { id: 'kafka', label: 'Kafka', kind: 'data' },
    { id: 'grafana', label: 'Grafana', kind: 'observability' },
    { id: 'alloy', label: 'Alloy', kind: 'observability' },
    { id: 'loki', label: 'Loki', kind: 'observability' },
    { id: 'exporter', label: 'Exporter', kind: 'observability' },
    { id: 'prometheus', label: 'Prometheus', kind: 'observability' },
  ],
  edges: [
    { from: 'app', to: 'postgres/app', kind: 'data', label: 'its database' },
    { from: 'app', to: 'alloy', kind: 'telemetry' },
    { from: 'alloy', to: 'loki', kind: 'telemetry' },
    { from: 'grafana', to: 'loki', kind: 'telemetry' },
    { from: 'prometheus', to: 'exporter', kind: 'telemetry' },
    { from: 'alloy', to: 'prometheus', kind: 'telemetry' },
  ],
});

const at = (layout: ReturnType<typeof layoutMap>, id: string) =>
  layout.nodes.find(({ node }) => node.id === id)!;

describe('the map layout', () => {
  it('puts each kind in its own lane and centres the shorter ones', () => {
    const layout = layoutMap(MAP);

    expect(layout.lanes.map(({ kind }) => kind)).toEqual(['ui', 'app', 'data']);
    expect(at(layout, 'a').x).toBe(at(layout, 'b').x);
    expect(at(layout, 'b').y - at(layout, 'a').y).toBeGreaterThan(NODE_HEIGHT);
    expect(at(layout, 'ui').y).toBeGreaterThan(at(layout, 'a').y);
    expect(at(layout, 'ui').y).toBeLessThan(at(layout, 'b').y);
    expect(layout.width).toBeGreaterThan(3 * NODE_WIDTH);
    expect(layout.divider).toBeNull();
  });

  it('draws forward calls left to right, calls back the other way, and loops within a lane', () => {
    const layout = layoutMap(MAP);
    const [forward, within, back] = layout.edges.map(({ path }) => path);

    expect(forward.startsWith(`M ${at(layout, 'ui').x + NODE_WIDTH} `)).toBe(true);
    expect(within.split(' ')[1]).toBe(within.split(' ').at(-2));
    expect(back.startsWith(`M ${at(layout, 'db').x} `)).toBe(true);
  });

  it('puts the label of an arrow halfway along it', () => {
    const layout = layoutMap(MAP);
    const ui = at(layout, 'ui');
    const a = at(layout, 'a');
    const [forward] = layout.edges;

    expect(forward.labelX).toBe((ui.x + NODE_WIDTH + a.x) / 2);
    expect(forward.labelY).toBe((ui.y + a.y) / 2 + NODE_HEIGHT / 2);
  });

  it('frames a group around its indented members, under the group itself', () => {
    const layout = layoutMap(STACK);
    const [group] = layout.groups;
    const postgres = at(layout, 'postgres');
    const member = at(layout, 'postgres/other');

    expect(layout.groups.map(({ node }) => node.id)).toEqual(['postgres']);
    expect(at(layout, 'postgres/app').y).toBeGreaterThan(postgres.y);
    expect(member.x).toBe(postgres.x + INDENT);
    expect(member.width).toBe(NODE_WIDTH - INDENT);
    expect(group.y).toBeLessThan(postgres.y);
    expect(group.y + group.height).toBeGreaterThan(member.y + NODE_HEIGHT);
    expect(at(layout, 'kafka').y).toBeGreaterThan(group.y + group.height);
  });

  it('lays the observability lane below the others, in stages along its arrows', () => {
    const layout = layoutMap(STACK);
    const stage = (id: string) => at(layout, id).column;
    const lowest = Math.max(...layout.nodes.filter(({ band }) => band === 'top').map(({ y }) => y));

    expect(layout.lanes.map(({ kind, band }) => [kind, band])).toEqual([
      ['app', 'top'],
      ['data', 'top'],
      ['observability', 'bottom'],
    ]);
    expect(layout.divider).toBeGreaterThan(lowest + NODE_HEIGHT);
    expect(at(layout, 'loki').y).toBeGreaterThan(layout.divider!);
    expect([stage('grafana'), stage('alloy')]).toEqual([0, 0]);
    expect([stage('loki'), stage('prometheus')]).toEqual([1, 1]);
    expect(stage('exporter')).toBe(2);
  });

  it('draws an arrow between the bands from the bottom of one box to the top of the other', () => {
    const layout = layoutMap(STACK);
    const app = at(layout, 'app');
    const alloy = at(layout, 'alloy');
    const down = layout.edges.find(({ edge }) => edge.to === 'alloy')!;

    expect(down.path.startsWith(`M ${app.x + NODE_WIDTH / 2} ${app.y + NODE_HEIGHT} `)).toBe(true);
    expect(down.path.endsWith(`${alloy.x + NODE_WIDTH / 2} ${alloy.y}`)).toBe(true);
  });

  it('survives a loop between observability nodes', () => {
    const loop = parseServiceMap({
      nodes: [
        { id: 'a', label: 'A', kind: 'observability' },
        { id: 'b', label: 'B', kind: 'observability' },
      ],
      edges: [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'a' },
      ],
    });

    expect(layoutMap(loop).nodes).toHaveLength(2);
  });
});
