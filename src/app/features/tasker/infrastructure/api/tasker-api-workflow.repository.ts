import { Injectable, inject } from '@angular/core';
import type { WorkflowRepository } from '../../domain/repositories';
import type { Run } from '../../domain/run';
import {
  workflowName,
  type Workflow,
  type WorkflowDraft,
  type WorkflowState,
  type WorkflowSummary,
} from '../../domain/workflow';
import { toRun, type RunRow } from './run-row';
import { TaskerApi } from './tasker-api';
import {
  toWorkflow,
  toWorkflowSummary,
  type WorkflowListRow,
  type WorkflowRow,
} from './workflow-row';

@Injectable({ providedIn: 'root' })
export class TaskerApiWorkflowRepository implements WorkflowRepository {
  private readonly api = inject(TaskerApi);

  async list(state?: WorkflowState): Promise<WorkflowSummary[]> {
    const { workflows } = await this.api.get<WorkflowListRow>('/workflows', { state });
    return workflows.map(toWorkflowSummary);
  }

  async get(id: string): Promise<Workflow> {
    return toWorkflow(await this.api.get<WorkflowRow>(path(id)));
  }

  async save(draft: WorkflowDraft): Promise<Workflow> {
    const row = await this.api.put<WorkflowRow>(path(draft.id), {
      name: workflowName(draft.name),
      description: draft.description,
      cards: draft.cards,
      connections: draft.connections,
    });
    return toWorkflow(row);
  }

  async remove(id: string): Promise<void> {
    await this.api.delete(path(id));
  }

  async run(id: string): Promise<Run> {
    return toRun(await this.api.post<RunRow>(`${path(id)}/runs`));
  }

  pause(id: string): Promise<Workflow> {
    return this.change(id, 'pause');
  }

  resume(id: string): Promise<Workflow> {
    return this.change(id, 'resume');
  }

  archive(id: string): Promise<Workflow> {
    return this.change(id, 'archive');
  }

  private async change(id: string, action: string): Promise<Workflow> {
    return toWorkflow(await this.api.post<WorkflowRow>(`${path(id)}/${action}`));
  }
}

function path(id: string): string {
  return `/workflows/${encodeURIComponent(id)}`;
}
