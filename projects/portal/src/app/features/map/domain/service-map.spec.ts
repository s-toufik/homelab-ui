import {
  SHOWN_AT_FIRST,
  connected,
  hiddenKinds,
  lanes,
  matching,
  members,
  neighbours,
  parseServiceMap,
  shownEdges,
} from './service-map';

const BODY = {
  nodes: [
    { id: 'homelab-ui', label: 'homelab-ui', kind: 'ui', description: 'The portal' },
    { id: 'tasker-service', label: 'tasker-service', kind: 'app', namespace: 'apps' },
    { id: 'postgres', label: 'PostgreSQL', kind: 'data', namespace: 'databases' },
    { id: 'postgres/tasker-service', label: 'tasker-service', kind: 'data', group: 'postgres' },
    { id: 'kafka', label: 'Kafka', kind: 'data' },
    { id: 'keycloak', label: 'Keycloak', kind: 'platform' },
    { id: 'alloy-receiver', label: 'Alloy receiver', kind: 'observability' },
  ],
  edges: [
    { from: 'homelab-ui', to: 'tasker-service', label: '/api/tasker' },
    { from: 'tasker-service', to: 'postgres/tasker-service', label: 'its database', kind: 'data' },
    { from: 'tasker-service', to: 'kafka', label: 'writes', kind: 'data' },
    { from: 'tasker-service', to: 'keycloak', label: 'service token', kind: 'sign-in' },
    { from: 'tasker-service', to: 'alloy-receiver', label: 'OTLP', kind: 'telemetry' },
  ],
};

describe('the service map', () => {
  it('reads nodes and edges, with defaults for what an older map leaves out', () => {
    const map = parseServiceMap({
      nodes: [
        { id: 'a', label: 'A', kind: 'app' },
        { id: 'b', label: 'B', kind: 'app' },
      ],
      edges: [{ from: 'a', to: 'b' }],
    });

    expect(map.nodes[0]).toEqual({
      id: 'a',
      label: 'A',
      kind: 'app',
      description: '',
      namespace: '',
      group: null,
    });
    expect(map.edges[0]).toEqual({ from: 'a', to: 'b', label: '', kind: 'call' });
  });

  it('keeps the namespace, the group and the kind of each arrow', () => {
    const map = parseServiceMap(BODY);

    expect(map.nodes[1].namespace).toBe('apps');
    expect(map.nodes[3].group).toBe('postgres');
    expect(map.edges.map(({ kind }) => kind)).toEqual([
      'call',
      'data',
      'data',
      'sign-in',
      'telemetry',
    ]);
  });

  it('refuses a map without lists, unknown kinds, two nodes with one id and loose edges', () => {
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
    expect(() =>
      parseServiceMap({
        nodes: [{ id: 'a', label: 'A', kind: 'app' }],
        edges: [{ from: 'a', to: 'a', kind: 'magic' }],
      }),
    ).toThrow('Map edge a → a has an unknown kind: magic');
  });

  it('refuses a group that is no node, is itself grouped or holds another kind', () => {
    const node = (id: string, kind: string, group?: string) => ({ id, label: id, kind, group });

    expect(() => parseServiceMap({ nodes: [node('a', 'data', 'nowhere')], edges: [] })).toThrow(
      'Map node a is in an unknown group: nowhere',
    );
    expect(() =>
      parseServiceMap({
        nodes: [node('g', 'data'), node('h', 'data', 'g'), node('a', 'data', 'h')],
        edges: [],
      }),
    ).toThrow('Map group h is itself in a group');
    expect(() =>
      parseServiceMap({ nodes: [node('g', 'data'), node('a', 'app', 'g')], edges: [] }),
    ).toThrow('Map node a is not of the kind of its group g');
  });

  it('shows calls and data at first, and lists the hidden kinds a node still has', () => {
    const map = parseServiceMap(BODY);
    const shown = shownEdges(map, SHOWN_AT_FIRST);

    expect(shown.map(({ to }) => to)).toEqual([
      'tasker-service',
      'postgres/tasker-service',
      'kafka',
    ]);
    expect(hiddenKinds(map, 'tasker-service', SHOWN_AT_FIRST)).toEqual(['sign-in', 'telemetry']);
    expect(hiddenKinds(map, 'homelab-ui', SHOWN_AT_FIRST)).toEqual([]);
  });

  it('lists the neighbours over the shown arrows, and lights a group with its members', () => {
    const map = parseServiceMap(BODY);
    const tasker = neighbours(map, 'tasker-service', shownEdges(map, SHOWN_AT_FIRST));

    expect(tasker.calls.map(({ node, label, kind }) => [node.id, label, kind])).toEqual([
      ['postgres/tasker-service', 'its database', 'data'],
      ['kafka', 'writes', 'data'],
    ]);
    expect(tasker.calledBy.map(({ node }) => node.id)).toEqual(['homelab-ui']);
    expect(neighbours(map, 'tasker-service').calls).toHaveLength(4);
    expect(members(map, 'postgres').map(({ id }) => id)).toEqual(['postgres/tasker-service']);
    expect([...connected(map, 'postgres')]).toEqual(['postgres', 'postgres/tasker-service']);
    expect([...connected(map, 'keycloak', shownEdges(map, SHOWN_AT_FIRST))]).toEqual(['keycloak']);
  });

  it('finds nodes by every word of a search, in their name, description or namespace', () => {
    const map = parseServiceMap(BODY);

    expect(matching(map, '  ')).toBeNull();
    expect([...matching(map, 'tasker')!]).toEqual(['tasker-service', 'postgres/tasker-service']);
    expect([...matching(map, 'APPS tasker')!]).toEqual(['tasker-service']);
    expect([...matching(map, 'portal')!]).toEqual(['homelab-ui']);
  });

  it('sorts the nodes into lanes by kind, leaving out empty kinds', () => {
    expect(lanes(parseServiceMap(BODY)).map(({ kind, nodes }) => [kind, nodes.length])).toEqual([
      ['ui', 1],
      ['app', 1],
      ['data', 3],
      ['platform', 1],
      ['observability', 1],
    ]);
  });
});
