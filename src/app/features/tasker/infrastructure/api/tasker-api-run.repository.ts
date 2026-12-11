import { Injectable, inject } from '@angular/core';
import type { RunRepository } from '../../domain/repositories';
import type { Run, RunDetail, RunDraft, RunQuery } from '../../domain/run';
import { workflowName } from '../../domain/workflow';
import { toRun, toRunDetail, type RunDetailRow, type RunListRow, type RunRow } from './run-row';
import { TaskerApi } from './tasker-api';

@Injectable({ providedIn: 'root' })
export class TaskerApiRunRepository implements RunRepository {
  private readonly api = inject(TaskerApi);

  async list(query: RunQuery = {}): Promise<Run[]> {
    const { runs } = await this.api.get<RunListRow>('/runs', runParameters(query));
    return runs.map(toRun);
  }

  async get(id: string): Promise<RunDetail> {
    return toRunDetail(await this.api.get<RunDetailRow>(path(id)));
  }

  async start(draft: RunDraft): Promise<Run> {
    const row = await this.api.post<RunRow>('/runs', {
      name: workflowName(draft.name),
      cards: draft.cards,
      connections: draft.connections,
    });
    return toRun(row);
  }

  async cancel(id: string): Promise<Run> {
    return toRun(await this.api.post<RunRow>(`${path(id)}/cancel`));
  }
}

export function runParameters(query: RunQuery) {
  return { workflow_id: query.workflowId, status: query.status, limit: query.limit };
}

function path(id: string): string {
  return `/runs/${encodeURIComponent(id)}`;
}
