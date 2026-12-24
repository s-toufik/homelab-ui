import { cardResults, isSettled, stepDepth, type RunStep } from './run';

function step(cardPath: string, status: RunStep['status'], patch: Partial<RunStep> = {}): RunStep {
  return {
    cardPath,
    kind: 'code',
    label: cardPath,
    status,
    output: null,
    error: null,
    startedAt: '2026-12-10T07:00:00Z',
    finishedAt: null,
    ...patch,
  };
}

describe('run', () => {
  it('knows when a run has settled', () => {
    expect(isSettled('QUEUED')).toBe(false);
    expect(isSettled('RUNNING')).toBe(false);
    expect(isSettled('CANCELLED')).toBe(true);
  });

  it('shows each top-level card result and leaves inner steps to the run detail', () => {
    const steps = [
      step('fetch', 'SUCCEEDED', { output: { status: 200 } }),
      step('loop', 'RUNNING'),
      step('loop/each[0]/parse', 'FAILED', { error: 'bad row' }),
      step('notify', 'SKIPPED'),
      step('wait', 'CANCELLED'),
      step('parse', 'FAILED'),
    ];

    expect(cardResults(steps)).toEqual({
      fetch: { status: 'success', output: { status: 200 } },
      loop: { status: 'running' },
      notify: { status: 'skipped' },
      wait: { status: 'cancelled' },
      parse: { status: 'error', error: 'The card failed' },
    });
    expect(stepDepth(steps[2])).toBe(2);
  });
});
