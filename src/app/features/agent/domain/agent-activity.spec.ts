import {
  delegationsInProgress,
  mergedDelegations,
  moodOf,
  phraseOf,
  reportedDelegations,
} from './agent-activity';
import { applyProgress, emptyProgress } from './agent-progress';

describe('agent activity', () => {
  it('works while a turn runs or a task is handed to it, then waits, then rests', () => {
    const base = { localPhase: null, turns: 0, delegated: 0, waitingPlans: 0 };
    expect(moodOf(base)).toBe('idle');
    expect(moodOf({ ...base, turns: 1 })).toBe('working');
    expect(moodOf({ ...base, localPhase: 'thinking' })).toBe('working');
    expect(moodOf({ ...base, delegated: 1, waitingPlans: 2 })).toBe('working');
    expect(moodOf({ ...base, waitingPlans: 1 })).toBe('waiting');
    expect(moodOf({ ...base, localPhase: 'error', delegated: 3 })).toBe('trouble');
  });

  it('describes each agent in its own words', () => {
    expect(phraseOf('kitchen', 'working')).toBe('Cooking up an answer');
    expect(phraseOf('unknown', 'idle')).toBe('Resting');
  });

  it('reads which agents this browser’s answer is waiting on', () => {
    const progress = [
      { kind: 'agent' as const, path: [], name: 'observation', state: 'working' },
      { kind: 'agent' as const, path: [], name: 'security', state: 'answered' },
    ].reduce(applyProgress, emptyProgress());

    expect(delegationsInProgress('supervisor', progress)).toEqual([
      { from: 'supervisor', to: 'observation' },
    ]);
    expect(delegationsInProgress(null, progress)).toEqual([]);
  });

  it('turns what each agent reports into one delegation per task', () => {
    const reported = reportedDelegations(
      new Map([
        ['supervisor', { turns: 1, delegations: [{ to: 'kitchen', count: 2 }] }],
        ['kitchen', { turns: 2, delegations: [] }],
      ]),
    );

    expect(reported).toEqual([
      { from: 'supervisor', to: 'kitchen' },
      { from: 'supervisor', to: 'kitchen' },
    ]);
  });

  it('counts a delegation seen here and reported by the agent once', () => {
    const seen = [{ from: 'supervisor', to: 'kitchen' }];
    const reported = [
      { from: 'supervisor', to: 'kitchen' },
      { from: 'supervisor', to: 'travel' },
    ];

    expect(mergedDelegations(seen, reported)).toEqual([
      { from: 'supervisor', to: 'kitchen' },
      { from: 'supervisor', to: 'travel' },
    ]);
  });
});
