import { TestBed } from '@angular/core/testing';
import { API_ROUTING, HOMELAB_SERVER_URL } from '@shared/infrastructure/homelab-server';
import { TaskerApiRunRepository } from './tasker-api-run.repository';

const RUN = {
  id: 'r1',
  workflow_id: 'w1',
  workflow_version: 3,
  name: 'Digest',
  owner: 'you',
  trigger: 'schedule',
  status: 'FAILED',
  error: 'fetch failed',
  requested_at: '2026-12-10T07:00:00Z',
  started_at: '2026-12-10T07:00:01Z',
  finished_at: '2026-12-10T07:00:03Z',
};

describe('TaskerApiRunRepository', () => {
  afterEach(() => vi.unstubAllGlobals());

  function repository(): TaskerApiRunRepository {
    TestBed.configureTestingModule({
      providers: [
        { provide: HOMELAB_SERVER_URL, useValue: 'http://server' },
        { provide: API_ROUTING, useValue: 'gateway' },
      ],
    });
    return TestBed.inject(TaskerApiRunRepository);
  }

  it('filters runs with only the query it was given', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ runs: [RUN] })));
    vi.stubGlobal('fetch', fetch);

    const runs = await repository().list({ workflowId: 'w1', limit: 50 });

    expect(fetch.mock.calls[0][0]).toBe('/api/tasker/v1/runs?workflow_id=w1&limit=50');
    expect(runs[0]).toMatchObject({
      id: 'r1',
      workflowId: 'w1',
      workflowVersion: 3,
      name: 'Digest',
      trigger: 'schedule',
      status: 'FAILED',
    });
  });

  it('reads a run with its cards and its steps by card path', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            ...RUN,
            output: { result: 3 },
            cards: [{ id: 'loop', x: 0, y: 0, config: { kind: 'for_each' } }],
            connections: [],
            steps: [
              {
                card_path: 'loop/each[0]/parse',
                kind: 'code',
                label: 'Parse',
                status: 'FAILED',
                error: 'bad row',
                started_at: '2026-12-10T07:00:02Z',
                finished_at: '2026-12-10T07:00:03Z',
              },
            ],
          }),
        ),
      ),
    );

    const detail = await repository().get('r1');

    expect(detail.cards.map((card) => card.id)).toEqual(['loop']);
    expect(detail.output).toEqual({ result: 3 });
    expect(detail.steps[0]).toMatchObject({
      cardPath: 'loop/each[0]/parse',
      status: 'FAILED',
      output: null,
      error: 'bad row',
    });
  });

  it('runs a draft and cancels a run with POST', async () => {
    const fetch = vi.fn().mockImplementation(async () => new Response(JSON.stringify(RUN)));
    vi.stubGlobal('fetch', fetch);

    const runs = repository();
    await runs.start({ name: ' ', cards: [], connections: [] });
    await runs.cancel('r1');

    expect(fetch.mock.calls.map(([url, init]) => [url, init.method])).toEqual([
      ['/api/tasker/v1/runs', 'POST'],
      ['/api/tasker/v1/runs/r1/cancel', 'POST'],
    ]);
    expect(JSON.parse(fetch.mock.calls[0][1].body).name).toBe('Untitled workflow');
  });
});
