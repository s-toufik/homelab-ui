import { byKind, connected, neighbours, parseServiceMap } from './service-map';

const BODY = {
  nodes: [
    { id: 'homelab-ui', label: 'homelab-ui', kind: 'ui', description: 'The portal' },
    { id: 'tasker-service', label: 'tasker-service', kind: 'app' },
    { id: 'postgres', label: 'PostgreSQL', kind: 'data' },
    { id: 'kafka', label: 'Kafka', kind: 'data' },
  ],
  edges: [
    { from: 'homelab-ui', to: 'tasker-service', label: '/api/tasker' },
    { from: 'tasker-service', to: 'postgres' },
    { from: 'tasker-service', to: 'kafka', label: 'notifications' },
  ],
};

describe('the service map', () => {
  it('reads nodes and edges, with no description and no label by default', () => {
    const map = parseServiceMap(BODY);
    expect(map.nodes[1]).toEqual({
      id: 'tasker-service',
      label: 'tasker-service',
      kind: 'app',
      description: '',
    });
    expect(map.edges[1]).toEqual({ from: 'tasker-service', to: 'postgres', label: '' });
  });

  it('refuses a map without lists, an unknown kind, two nodes with one id and a loose edge', () => {
    expect(() => parseServiceMap({ nodes: [] })).toThrow('a list of nodes and a list of edges');
    expect(() =>
      parseServiceMap({ nodes: [{ id: 'a', label: 'A', kind: 'robot' }], edges: [] }),
    ).toThrow('Map node a has an unknown kind: robot');
    expect(() =>
      parseServiceMap({
        nodes: [
          { id: 'a', label: 'A', kind: 'app' },
          { id: 'a', label: 'B', kind: 'app' },
        ],
        edges: [],
      }),
    ).toThrow('two nodes named a');
    expect(() =>
      parseServiceMap({
        nodes: [{ id: 'a', label: 'A', kind: 'app' }],
        edges: [{ from: 'a', to: 'b' }],
      }),
    ).toThrow('Map edge a → b names an unknown node: b');
  });

  it('lists what a node calls and what calls it, and lights it with its neighbours', () => {
    const map = parseServiceMap(BODY);
    const tasker = neighbours(map, 'tasker-service');
    expect(tasker.calls.map(({ node, label }) => [node.label, label])).toEqual([
      ['PostgreSQL', ''],
      ['Kafka', 'notifications'],
    ]);
    expect(tasker.calledBy.map(({ node }) => node.id)).toEqual(['homelab-ui']);
    expect([...connected(map, 'postgres')]).toEqual(['postgres', 'tasker-service']);
  });

  it('sorts the nodes into columns by kind, leaving out empty kinds', () => {
    expect(byKind(parseServiceMap(BODY)).map(({ kind, nodes }) => [kind, nodes.length])).toEqual([
      ['ui', 1],
      ['app', 1],
      ['data', 2],
    ]);
  });
});
