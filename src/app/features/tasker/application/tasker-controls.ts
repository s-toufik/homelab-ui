import { Injectable, inject } from '@angular/core';
import type { Run } from '../domain/run';
import { summaryOf, type WorkflowSummary } from '../domain/workflow';
import { RUN_REPOSITORY, TASKER_CONFIRM, WORKFLOW_REPOSITORY } from './tasker-tokens';

@Injectable({ providedIn: 'root' })
export class TaskerControls {
  private readonly workflows = inject(WORKFLOW_REPOSITORY);
  private readonly runs = inject(RUN_REPOSITORY);
  private readonly confirm = inject(TASKER_CONFIRM);

  async pause(workflow: WorkflowSummary): Promise<WorkflowSummary> {
    return summaryOf(await this.workflows.pause(workflow.id));
  }

  async resume(workflow: WorkflowSummary): Promise<WorkflowSummary> {
    return summaryOf(await this.workflows.resume(workflow.id));
  }

  async archive(workflow: WorkflowSummary): Promise<WorkflowSummary | null> {
    const question = `Archive "${workflow.name}"? It never runs again, and its queued or running runs are cancelled.`;
    if (!this.confirm(question)) return null;
    return summaryOf(await this.workflows.archive(workflow.id));
  }

  async remove(workflow: WorkflowSummary): Promise<boolean> {
    const question = `Delete "${workflow.name}"? Its queued and running runs are cancelled; its past runs stay listed.`;
    if (!this.confirm(question)) return false;
    await this.workflows.remove(workflow.id);
    return true;
  }

  async cancelRun(run: Run): Promise<Run | null> {
    if (!this.confirm(`Cancel this run of "${run.name}"?`)) return null;
    return this.runs.cancel(run.id);
  }
}
