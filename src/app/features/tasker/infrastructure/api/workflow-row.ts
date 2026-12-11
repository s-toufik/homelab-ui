import {
  UNTITLED_WORKFLOW,
  sanitizeGraph,
  type Workflow,
  type WorkflowState,
  type WorkflowSummary,
} from '../../domain/workflow';

interface ScheduleRow {
  readonly cron: string;
  readonly timezone: string;
  readonly next_run_at: string | null;
  readonly last_run_at: string | null;
}

export interface WorkflowSummaryRow {
  readonly id: string;
  readonly owner: string;
  readonly name: string;
  readonly description: string;
  readonly state: WorkflowState;
  readonly version: number;
  readonly updated_at: string;
  readonly next_run_at: string | null;
  readonly last_run_at: string | null;
}

export interface WorkflowRow {
  readonly id: string;
  readonly owner: string;
  readonly name: string;
  readonly description: string;
  readonly state: WorkflowState;
  readonly version: number;
  readonly cards?: unknown;
  readonly connections?: unknown;
  readonly created_at: string;
  readonly updated_at: string;
  readonly problems: readonly string[];
  readonly runnable: boolean;
  readonly schedule: ScheduleRow | null;
}

export interface WorkflowListRow {
  readonly workflows: readonly WorkflowSummaryRow[];
}

export function toWorkflowSummary(row: WorkflowSummaryRow): WorkflowSummary {
  return {
    id: row.id,
    owner: row.owner,
    name: row.name || UNTITLED_WORKFLOW,
    description: row.description,
    state: row.state,
    version: row.version,
    updatedAt: row.updated_at,
    nextRunAt: row.next_run_at,
    lastRunAt: row.last_run_at,
  };
}

export function toWorkflow(row: WorkflowRow): Workflow {
  return {
    id: row.id,
    owner: row.owner,
    name: row.name || UNTITLED_WORKFLOW,
    description: row.description,
    state: row.state,
    version: row.version,
    ...sanitizeGraph(row),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    problems: row.problems,
    runnable: row.runnable,
    schedule: row.schedule && {
      cron: row.schedule.cron,
      timezone: row.schedule.timezone,
      nextRunAt: row.schedule.next_run_at,
      lastRunAt: row.schedule.last_run_at,
    },
  };
}
