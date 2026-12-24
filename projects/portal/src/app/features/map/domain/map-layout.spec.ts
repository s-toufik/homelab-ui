import { NODE_HEIGHT, NODE_WIDTH, layoutMap } from './map-layout';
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

describe('the map layout', () => {
  it('puts each kind in its own column and centres the shorter ones', () => {
    const layout = layoutMap(MAP);
    const at = (id: string) => layout.nodes.find(({ node }) => node.id === id)!;

    expect(layout.columns.map(({ kind }) => kind)).toEqual(['ui', 'app', 'data']);
    expect(at('a').x).toBe(at('b').x);
    expect(at('b').y - at('a').y).toBeGreaterThan(NODE_HEIGHT);
    expect(at('ui').y).toBeGreaterThan(at('a').y);
    expect(at('ui').y).toBeLessThan(at('b').y);
    expect(layout.width).toBeGreaterThan(3 * NODE_WIDTH);
  });

  it('draws forward calls right to left, calls back the other way, and loops within a column', () => {
    const layout = layoutMap(MAP);
    const ui = layout.nodes.find(({ node }) => node.id === 'ui')!;
    const db = layout.nodes.find(({ node }) => node.id === 'db')!;
    const [forward, within, back] = layout.edges.map(({ path }) => path);

    expect(forward.startsWith(`M ${ui.x + NODE_WIDTH} `)).toBe(true);
    expect(within.split(' ')[1]).toBe(within.split(' ').at(-2));
    expect(back.startsWith(`M ${db.x} `)).toBe(true);
  });
});
