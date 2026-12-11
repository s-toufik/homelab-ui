import { Injectable, inject } from '@angular/core';
import type { OwnerSummary } from '../../domain/owner';
import type { TaskerAdminRepository } from '../../domain/repositories';
import type { Run, RunQuery } from '../../domain/run';
import type { WorkflowState, WorkflowSummary } from '../../domain/workflow';
import { toRun, type RunListRow } from './run-row';
import { runParameters } from './tasker-api-run.repository';
import { TaskerApi } from './tasker-api';
import { toWorkflowSummary, type WorkflowListRow } from './workflow-row';

interface OwnerRow {
  readonly owner: string;
  readonly workflows: number;
  readonly runs: number;
  readonly active_runs: number;
  readonly last_run_at: string | null;
}

interface OwnerListRow {
  readonly owners: readonly OwnerRow[];
}

@Injectable({ providedIn: 'root' })
export class TaskerApiAdminRepository implements TaskerAdminRepository {
  private readonly api = inject(TaskerApi);

  async owners(): Promise<OwnerSummary[]> {
    const { owners } = await this.api.get<OwnerListRow>('/admin/owners');
    return owners.map((row) => ({
      owner: row.owner,
      workflows: row.workflows,
      runs: row.runs,
      activeRuns: row.active_runs,
      lastRunAt: row.last_run_at,
    }));
  }

  async workflows(owner: string, state?: WorkflowState): Promise<WorkflowSummary[]> {
    const { workflows } = await this.api.get<WorkflowListRow>('/admin/workflows', { owner, state });
    return workflows.map(toWorkflowSummary);
  }

  async runs(owner: string, query: RunQuery = {}): Promise<Run[]> {
    const { runs } = await this.api.get<RunListRow>('/admin/runs', {
      owner,
      ...runParameters(query),
    });
    return runs.map(toRun);
  }
}
