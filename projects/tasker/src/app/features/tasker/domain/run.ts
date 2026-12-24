import type { CardResult, WorkflowGraph } from './workflow';

export const RUN_STATUSES = ['QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED'] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

export type StepStatus = 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'SKIPPED' | 'CANCELLED';
export type RunTrigger = 'manual' | 'schedule';

export interface Run {
  readonly id: string;
  readonly workflowId: string | null;
  readonly workflowVersion: number | null;
  readonly name: string;
  readonly owner: string;
  readonly trigger: RunTrigger;
  readonly status: RunStatus;
  readonly error: string | null;
  readonly requestedAt: string;
  readonly startedAt: string | null;
  readonly finishedAt: string | null;
}

export interface RunStep {
  readonly cardPath: string;
  readonly kind: string;
  readonly label: string;
  readonly status: StepStatus;
  readonly output: unknown;
  readonly error: string | null;
  readonly startedAt: string;
  readonly finishedAt: string | null;
}

export interface RunDetail extends Run, WorkflowGraph {
  readonly output: unknown;
  readonly steps: readonly RunStep[];
}

export interface RunDraft extends WorkflowGraph {
  readonly name: string;
}

export interface RunQuery {
  readonly workflowId?: string;
  readonly status?: RunStatus;
  readonly limit?: number;
}

const PATH_SEPARATOR = '/';

export function isSettled(status: RunStatus): boolean {
  return status !== 'QUEUED' && status !== 'RUNNING';
}

export function stepDepth(step: RunStep): number {
  return step.cardPath.split(PATH_SEPARATOR).length - 1;
}

export function cardResults(steps: readonly RunStep[]): Record<string, CardResult> {
  return Object.fromEntries(
    steps.filter((step) => stepDepth(step) === 0).map((step) => [step.cardPath, cardResult(step)]),
  );
}

function cardResult(step: RunStep): CardResult {
  switch (step.status) {
    case 'RUNNING':
      return { status: 'running' };
    case 'SUCCEEDED':
      return { status: 'success', output: step.output };
    case 'FAILED':
      return { status: 'error', error: step.error ?? 'The card failed' };
    case 'SKIPPED':
      return { status: 'skipped' };
    case 'CANCELLED':
      return { status: 'cancelled' };
  }
}
