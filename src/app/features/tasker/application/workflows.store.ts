import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import type { WorkflowState, WorkflowSummary } from '../domain/workflow';
import type { ListState } from './list-state';
import { RunList } from './run-list';
import { TaskerControls } from './tasker-controls';
import { RUN_REPOSITORY, WORKFLOW_REPOSITORY } from './tasker-tokens';
import { WorkflowActions } from './workflow-actions';

const RUN_PAGE_SIZE = 50;
const REFRESH_MS = 5000;

@Injectable()
export class WorkflowsStore {
  private readonly repository = inject(WORKFLOW_REPOSITORY);
  private readonly runRepository = inject(RUN_REPOSITORY);
  private readonly controls = inject(TaskerControls);

  readonly actions = new WorkflowActions(this.controls);
  readonly runs = new RunList(this.runRepository, this.controls);
  readonly state = signal<ListState>('loading');
  readonly filter = signal<WorkflowState | ''>('');
  readonly selectedId = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly workflows = this.actions.workflows;
  readonly error = this.actions.error;
  readonly selected = computed(
    () => this.workflows().find((workflow) => workflow.id === this.selectedId()) ?? null,
  );

  constructor() {
    const timer = setInterval(() => {
      if (this.runs.active()) void this.refreshRuns();
    }, REFRESH_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  async load(): Promise<void> {
    this.state.set('loading');
    const loaded = await this.actions.attempt(async () =>
      this.workflows.set(await this.repository.list(this.filter() || undefined)),
    );
    this.state.set(loaded ? 'ready' : 'error');
    await this.refreshRuns();
  }

  filterBy(state: WorkflowState | ''): Promise<void> {
    this.filter.set(state);
    return this.load();
  }

  async select(workflow: WorkflowSummary): Promise<void> {
    this.selectedId.set(this.selectedId() === workflow.id ? null : workflow.id);
    this.runs.close();
    await this.refreshRuns();
  }

  runNow(workflow: WorkflowSummary): Promise<boolean> {
    this.notice.set(null);
    return this.actions.attempt(async () => {
      await this.repository.run(workflow.id);
      this.notice.set(`"${workflow.name}" is queued.`);
      this.selectedId.set(workflow.id);
      await this.refreshRuns();
    });
  }

  async remove(workflow: WorkflowSummary): Promise<void> {
    if ((await this.actions.remove(workflow)) && this.selectedId() === workflow.id) {
      this.selectedId.set(null);
      await this.refreshRuns();
    }
  }

  async refreshRuns(): Promise<void> {
    const workflowId = this.selectedId() ?? undefined;
    await Promise.all([
      this.runs.show(() => this.runRepository.list({ workflowId, limit: RUN_PAGE_SIZE })),
      this.runs.refreshSelected(),
    ]);
  }
}
