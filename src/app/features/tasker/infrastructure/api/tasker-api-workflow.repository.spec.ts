import { TestBed } from '@angular/core/testing';
import {
  API_ROUTING,
  HOMELAB_SERVER_URL,
  type ApiRouting,
} from '@shared/infrastructure/homelab-server';
import { TaskerApiWorkflowRepository } from './tasker-api-workflow.repository';

const WORKFLOW = {
  id: 'w1',
  owner: 'you',
  name: 'Alerts',
  description: '',
  state: 'ACTIVE',
  version: 2,
  cards: [
    { id: 't', x: 0, y: 0, config: { kind: 'trigger', start: 'schedule' } },
    { id: 'n', x: 260, y: 0, config: { kind: 'notification', channel: 'email' } },
    { id: 'broken', x: 0, y: 0 },
  ],
  connections: [
    { id: 'c1', fromId: 't', toId: 'n', fromPort: 'out' },
    { id: 'c2', fromId: 't', toId: 'broken', fromPort: 'out' },
  ],
  created_at: '2026-12-01T07:00:00Z',
  updated_at: '2026-12-10T07:00:00Z',
  problems: ['Card n needs a subject'],
  runnable: false,
  schedule: {
    cron: '0 7 * * *',
    timezone: 'UTC',
    next_run_at: '2026-12-11T07:00:00Z',
    last_run_at: null,
  },
};

describe('TaskerApiWorkflowRepository', () => {
  afterEach(() => vi.unstubAllGlobals());

  function repository(routing: ApiRouting = 'direct'): TaskerApiWorkflowRepository {
    TestBed.configureTestingModule({
      providers: [
        { provide: HOMELAB_SERVER_URL, useValue: 'http://server' },
        { provide: API_ROUTING, useValue: routing },
      ],
    });
    return TestBed.inject(TaskerApiWorkflowRepository);
  }

  function answer(body: unknown) {
    const fetch = vi.fn().mockImplementation(async () => new Response(JSON.stringify(body)));
    vi.stubGlobal('fetch', fetch);
    return fetch;
  }

  it('goes through the gateway path in production and filters by state', async () => {
    const fetch = answer({ workflows: [] });

    await repository('gateway').list('PAUSED');

    expect(fetch.mock.calls[0][0]).toBe('/api/tasker/v1/workflows?state=PAUSED');
  });

  it('calls tasker-service on its own port in development', async () => {
    const fetch = answer({ workflows: [] });

    await repository('direct').list();

    expect(fetch.mock.calls[0][0]).toBe('http://server:8003/v1/workflows');
  });

  it('saves with PUT and never sends an empty name', async () => {
    const fetch = answer(WORKFLOW);

    await repository().save({
      id: 'w1',
      name: '   ',
      description: 'd',
      cards: [],
      connections: [],
    });

    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('http://server:8003/v1/workflows/w1');
    expect(init.method).toBe('PUT');
    expect(init.headers['X-Homelab-Request']).toBe('1');
    expect(JSON.parse(init.body)).toEqual({
      name: 'Untitled workflow',
      description: 'd',
      cards: [],
      connections: [],
    });
  });

  it('reads a workflow with its problems and schedule, keeping only the cards it can read', async () => {
    answer(WORKFLOW);

    const workflow = await repository().get('w1');

    expect(workflow.cards.map((card) => card.id)).toEqual(['t', 'n']);
    expect(workflow.connections.map((connection) => connection.id)).toEqual(['c1']);
    expect(workflow).toMatchObject({
      state: 'ACTIVE',
      version: 2,
      problems: ['Card n needs a subject'],
      runnable: false,
      schedule: { cron: '0 7 * * *', nextRunAt: '2026-12-11T07:00:00Z', lastRunAt: null },
    });
  });

  it('runs, pauses and archives through the workflow routes', async () => {
    const fetch = answer(WORKFLOW);

    const workflows = repository();
    await workflows.pause('w1');
    await workflows.archive('w1');

    expect(fetch.mock.calls.map(([url, init]) => [url, init.method])).toEqual([
      ['http://server:8003/v1/workflows/w1/pause', 'POST'],
      ['http://server:8003/v1/workflows/w1/archive', 'POST'],
    ]);
  });

  it('says when tasker-service cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(repository().list()).rejects.toThrow("Can't reach tasker-service");
  });
});
