import type { Run, RunDetail, RunStatus, RunStep, RunTrigger, StepStatus } from '../../domain/run';
import { sanitizeGraph } from '../../domain/workflow';

export interface RunRow {
  readonly id: string;
  readonly workflow_id: string | null;
  readonly workflow_version: number | null;
  readonly name: string;
  readonly owner: string;
  readonly trigger: RunTrigger;
  readonly status: RunStatus;
  readonly error: string | null;
  readonly requested_at: string;
  readonly started_at: string | null;
  readonly finished_at: string | null;
}

export interface RunStepRow {
  readonly card_path: string;
  readonly kind: string;
  readonly label: string;
  readonly status: StepStatus;
  readonly output?: unknown;
  readonly error: string | null;
  readonly started_at: string;
  readonly finished_at: string | null;
}

export interface RunDetailRow extends RunRow {
  readonly output?: unknown;
  readonly cards?: unknown;
  readonly connections?: unknown;
  readonly steps: readonly RunStepRow[];
}

export interface RunListRow {
  readonly runs: readonly RunRow[];
}

export function toRun(row: RunRow): Run {
  return {
    id: row.id,
    workflowId: row.workflow_id,
    workflowVersion: row.workflow_version,
    name: row.name,
    owner: row.owner,
    trigger: row.trigger,
    status: row.status,
    error: row.error,
    requestedAt: row.requested_at,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
  };
}

export function toRunDetail(row: RunDetailRow): RunDetail {
  return {
    ...toRun(row),
    ...sanitizeGraph(row),
    output: row.output ?? null,
    steps: row.steps.map(toRunStep),
  };
}

function toRunStep(row: RunStepRow): RunStep {
  return {
    cardPath: row.card_path,
    kind: row.kind,
    label: row.label,
    status: row.status,
    output: row.output ?? null,
    error: row.error,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
  };
}
