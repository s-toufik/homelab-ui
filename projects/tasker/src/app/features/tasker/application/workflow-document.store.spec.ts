import type { Run, RunDetail } from '../domain/run';
import type { Workflow } from '../domain/workflow';
import type { RunLauncher } from './run-launcher';
import { WorkflowDocumentStore } from './workflow-document.store';

const RUN: Run = {
  id: 'r1',
  workflowId: null,
  workflowVersion: null,
  name: 'Test',
  owner: 'you',
  trigger: 'manual',
  status: 'QUEUED',
  error: null,
  requestedAt: '2026-12-10T07:00:00Z',
  startedAt: null,
  finishedAt: null,
};

function detail(patch: Partial<RunDetail>): RunDetail {
  return { ...RUN, output: null, cards: [], connections: [], steps: [], ...patch };
}

function launcher(details: readonly RunDetail[]) {
  return {
    runSaved: vi.fn().mockResolvedValue(RUN),
    runDraft: vi.fn().mockResolvedValue(RUN),
    follow: vi.fn(async function* () {
      yield* details;
    }),
    cancel: vi.fn().mockResolvedValue({ ...RUN, status: 'CANCELLED' }),
  };
}

function store(runs = launcher([]), persisted = true): WorkflowDocumentStore {
  let next = 0;
  return new WorkflowDocumentStore(
    {
      id: 'w',
      name: 'Test',
      description: '',
      cards: [],
      connections: [],
      dirty: false,
      persisted,
    },
    runs as unknown as RunLauncher,
    () => `id-${next++}`,
  );
}

describe('WorkflowDocumentStore', () => {
  it('names a card, sets and clears its fields', () => {
    const document = store();
    const http = document.addCard({ kind: 'http', method: 'GET' });

    document.renameCard(http, '  Fetch pods ');
    document.setField(http, 'url', 'https://example.com');
    document.setField(http, 'method', null);

    expect(document.cards()[0]).toMatchObject({
      label: 'Fetch pods',
      config: { kind: 'http', url: 'https://example.com' },
    });
    expect(document.cards()[0].config).not.toHaveProperty('method');
    expect(document.dirty()).toBe(true);
  });

  it('connects through a named port once', () => {
    const document = store();
    const condition = document.addCard({ kind: 'condition' });
    const notify = document.addCard({ kind: 'notification' });

    document.connect(condition, 'true', notify);
    document.connect(condition, 'true', notify);
    document.connect(condition, 'false', notify);

    expect(document.connections().map((c) => c.fromPort)).toEqual(['true', 'false']);
  });

  it('wraps the selection into a container and unwraps it again', () => {
    const document = store();
    const a = document.addCard({ kind: 'code' });
    const b = document.addCard({ kind: 'code' });
    document.connect(a, 'out', b);
    document.select(a);
    document.select(b, true);

    const loop = document.wrapSelected({ kind: 'for_each', name: 'Each row' })!;
    expect(document.cards().map((card) => card.id)).toEqual([loop]);

    document.unwrap(loop, () => 'out');
    expect(document.cards()).toHaveLength(2);
    expect(document.selectedIds()).toHaveLength(2);
  });

  it('runs a saved, unchanged workflow as itself and shows each card result', async () => {
    const runs = launcher([
      detail({ status: 'RUNNING' }),
      detail({
        status: 'SUCCEEDED',
        steps: [
          {
            cardPath: 'id-0',
            kind: 'http',
            label: '',
            status: 'SUCCEEDED',
            output: { status: 200 },
            error: null,
            startedAt: '2026-12-10T07:00:01Z',
            finishedAt: '2026-12-10T07:00:02Z',
          },
        ],
      }),
    ]);
    const document = store(runs);
    const http = document.addCard({ kind: 'http' });
    document.applySaved({ state: 'ACTIVE', problems: [], schedule: null } as unknown as Workflow);

    await document.run();

    expect(runs.runSaved).toHaveBeenCalledWith('w');
    expect(document.results()[http]).toEqual({ status: 'success', output: { status: 200 } });
    expect(document.runStatus()).toBe('SUCCEEDED');
    expect(document.running()).toBe(false);
  });

  it('runs a changed canvas as a draft, and shows why a run failed', async () => {
    const runs = launcher([detail({ status: 'FAILED', error: 'Timed out' })]);
    const document = store(runs);
    document.addCard({ kind: 'code' });

    await document.run();

    expect(runs.runDraft).toHaveBeenCalledWith({
      name: 'Test',
      cards: document.cards(),
      connections: [],
    });
    expect(document.runError()).toBe('Timed out');
  });

  it('reports a run that could not start', async () => {
    const runs = launcher([]);
    runs.runSaved.mockRejectedValue(new Error('The workflow cannot run'));
    const document = store(runs);

    await document.run();

    expect(document.runError()).toBe('The workflow cannot run');
    expect(document.running()).toBe(false);
  });

  it('keeps what the server says after a save', () => {
    const document = store(launcher([]), false);
    document.addCard({ kind: 'trigger' });

    document.applySaved({
      state: 'PAUSED',
      problems: ['Connect the trigger to a card'],
      schedule: { cron: '0 7 * * *', timezone: 'UTC', nextRunAt: null, lastRunAt: null },
    } as unknown as Workflow);

    expect([document.dirty(), document.persisted(), document.state()]).toEqual([
      false,
      true,
      'PAUSED',
    ]);
    expect(document.problems()).toEqual(['Connect the trigger to a card']);
  });
});
