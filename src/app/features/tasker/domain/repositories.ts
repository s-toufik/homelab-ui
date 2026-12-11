import type { CardCatalog, CardConfig } from './card-catalog';
import type { CardFavorite } from './card-favorite';
import type { OwnerSummary } from './owner';
import type { Run, RunDetail, RunDraft, RunQuery } from './run';
import type { Workflow, WorkflowDraft, WorkflowState, WorkflowSummary } from './workflow';

export interface CardCatalogRepository {
  load(): Promise<CardCatalog>;
}

export interface WorkflowRepository {
  list(state?: WorkflowState): Promise<WorkflowSummary[]>;
  get(id: string): Promise<Workflow>;
  save(draft: WorkflowDraft): Promise<Workflow>;
  remove(id: string): Promise<void>;
  run(id: string): Promise<Run>;
  pause(id: string): Promise<Workflow>;
  resume(id: string): Promise<Workflow>;
  archive(id: string): Promise<Workflow>;
}

export interface CardFavoriteRepository {
  list(): Promise<CardFavorite[]>;
  add(name: string, config: CardConfig): Promise<CardFavorite>;
  remove(id: string): Promise<void>;
}

export interface RunRepository {
  list(query?: RunQuery): Promise<Run[]>;
  get(id: string): Promise<RunDetail>;
  start(draft: RunDraft): Promise<Run>;
  cancel(id: string): Promise<Run>;
}

export interface TaskerAdminRepository {
  owners(): Promise<OwnerSummary[]>;
  workflows(owner: string, state?: WorkflowState): Promise<WorkflowSummary[]>;
  runs(owner: string, query?: RunQuery): Promise<Run[]>;
}
