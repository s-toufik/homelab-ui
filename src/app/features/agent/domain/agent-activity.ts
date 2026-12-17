import type { ProgressNode } from './agent-progress';
import type { SwarmPhase } from '@shared/ui/swarm-avatar/swarm-avatar';

export type AgentMood = 'idle' | 'working' | 'waiting' | 'trouble';

export interface AgentSignals {
  readonly localPhase: SwarmPhase | null;
  readonly turns: number;
  readonly delegated: number;
  readonly waitingPlans: number;
}

export interface AgentActivity {
  readonly turns: number;
  readonly delegations: readonly { readonly to: string; readonly count: number }[];
}

export const NO_ACTIVITY: AgentActivity = { turns: 0, delegations: [] };

export function moodOf(signals: AgentSignals): AgentMood {
  if (signals.localPhase === 'error') return 'trouble';
  const running = !!signals.localPhase && signals.localPhase !== 'idle';
  if (running || signals.turns > 0 || signals.delegated > 0) return 'working';
  if (signals.waitingPlans > 0) return 'waiting';
  return 'idle';
}

const PHRASES: Readonly<Record<string, Record<AgentMood, string>>> = {
  supervisor: {
    idle: 'Baton down, ready to hand out the work',
    working: 'Conducting: passing the work to the right helper',
    waiting: 'A plan is waiting for your OK',
    trouble: 'Something went wrong in the last answer',
  },
  kitchen: {
    idle: 'Kitchen is tidy, the stove is warm',
    working: 'Cooking up an answer',
    waiting: 'A menu is waiting for your OK',
    trouble: 'Something burnt: the last answer failed',
  },
  travel: {
    idle: 'Bags packed, ready to go',
    working: 'Plotting the route',
    waiting: 'A trip plan is waiting for your OK',
    trouble: 'Flight delayed: the last answer failed',
  },
  observation: {
    idle: 'Keeping a quiet watch',
    working: 'Scanning metrics, logs and traces',
    waiting: 'A plan is waiting for your OK',
    trouble: 'Lost the signal: the last answer failed',
  },
  analysis: {
    idle: 'Charts ready, waiting for a question',
    working: 'Crunching the numbers',
    waiting: 'A query plan is waiting for your OK',
    trouble: 'The numbers did not add up: the last answer failed',
  },
  coding: {
    idle: 'Editor open, cursor blinking',
    working: 'Typing away',
    waiting: 'A change is waiting for your OK',
    trouble: 'Build broken: the last answer failed',
  },
  security: {
    idle: 'On guard',
    working: 'Checking every door',
    waiting: 'A check is waiting for your OK',
    trouble: 'Alarm: the last answer failed',
  },
};

export function phraseOf(agent: string, mood: AgentMood): string {
  const phrases = PHRASES[agent];
  if (phrases) return phrases[mood];
  return {
    idle: 'Resting',
    working: 'Working on an answer',
    waiting: 'A plan is waiting for your OK',
    trouble: 'The last answer failed',
  }[mood];
}

export interface Delegation {
  readonly from: string;
  readonly to: string;
}

export function reportedDelegations(activity: ReadonlyMap<string, AgentActivity>): Delegation[] {
  return [...activity].flatMap(([from, reported]) =>
    reported.delegations.flatMap(({ to, count }) =>
      Array.from({ length: count }, () => ({ from, to })),
    ),
  );
}

export function mergedDelegations(
  seen: readonly Delegation[],
  reported: readonly Delegation[],
): Delegation[] {
  const counts = (delegations: readonly Delegation[]) =>
    delegations.reduce((tally, { from, to }) => {
      const key = JSON.stringify([from, to]);
      return tally.set(key, (tally.get(key) ?? 0) + 1);
    }, new Map<string, number>());
  const local = counts(seen);
  const remote = counts(reported);
  return [...new Set([...local.keys(), ...remote.keys()])].flatMap((key) => {
    const [from, to] = JSON.parse(key) as [string, string];
    const count = Math.max(local.get(key) ?? 0, remote.get(key) ?? 0);
    return Array.from({ length: count }, () => ({ from, to }));
  });
}

export function delegationsInProgress(
  agent: string | null,
  progress: ProgressNode | undefined,
): Delegation[] {
  if (!agent || !progress) return [];
  return progress.agents
    .filter((child) => child.agent && child.state === 'working')
    .map((child) => ({ from: agent, to: child.agent! }));
}
