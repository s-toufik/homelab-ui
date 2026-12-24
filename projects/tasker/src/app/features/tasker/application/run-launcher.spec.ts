import { TestBed } from '@angular/core/testing';
import type { RunDetail, RunStatus } from '../domain/run';
import { RunLauncher, RunStillGoingError } from './run-launcher';
import { RUN_REPOSITORY, TASKER_WAIT, WORKFLOW_REPOSITORY } from './tasker-tokens';

function detail(status: RunStatus): RunDetail {
  return {
    id: 'r1',
    workflowId: null,
    workflowVersion: null,
    name: 'Digest',
    owner: 'you',
    trigger: 'manual',
    status,
    error: null,
    requestedAt: '2026-12-10T07:00:00Z',
    startedAt: null,
    finishedAt: null,
    output: null,
    cards: [],
    connections: [],
    steps: [],
  };
}

function launcher(get: () => Promise<RunDetail>) {
  const wait = vi.fn().mockResolvedValue(undefined);
  TestBed.configureTestingModule({
    providers: [
      { provide: WORKFLOW_REPOSITORY, useValue: {} },
      { provide: RUN_REPOSITORY, useValue: { get } },
      { provide: TASKER_WAIT, useValue: wait },
    ],
  });
  return { launcher: TestBed.inject(RunLauncher), wait };
}

async function collect(follow: AsyncGenerator<RunDetail>): Promise<RunStatus[]> {
  const statuses: RunStatus[] = [];
  for await (const step of follow) statuses.push(step.status);
  return statuses;
}

describe('RunLauncher', () => {
  it('follows a run until it settles', async () => {
    const answers = [detail('QUEUED'), detail('RUNNING'), detail('SUCCEEDED')];
    const { launcher: runs, wait } = launcher(() => Promise.resolve(answers.shift()!));

    expect(await collect(runs.follow('r1'))).toEqual(['QUEUED', 'RUNNING', 'SUCCEEDED']);
    expect(wait).toHaveBeenCalledTimes(2);
  });

  it('gives up on a run that never settles', async () => {
    const { launcher: runs } = launcher(() => Promise.resolve(detail('QUEUED')));

    await expect(collect(runs.follow('r1'))).rejects.toBeInstanceOf(RunStillGoingError);
  });
});
