import { Injectable, inject, signal } from '@angular/core';
import type { OwnerSummary } from '../domain/owner';
import type { ListState } from './list-state';
import { RunList } from './run-list';
import { TaskerControls } from './tasker-controls';
import { RUN_REPOSITORY, TASKER_ADMIN_REPOSITORY } from './tasker-tokens';
import { WorkflowActions } from './workflow-actions';

const RUN_PAGE_SIZE = 100;

@Injectable()
export class TaskerAdminStore {
  private readonly admin = inject(TASKER_ADMIN_REPOSITORY);
  private readonly controls = inject(TaskerControls);

  readonly actions = new WorkflowActions(this.controls);
  readonly runs = new RunList(inject(RUN_REPOSITORY), this.controls);
  readonly owners = signal<readonly OwnerSummary[]>([]);
  readonly owner = signal<string | null>(null);
  readonly state = signal<ListState>('loading');

  readonly workflows = this.actions.workflows;
  readonly error = this.actions.error;

  async load(): Promise<void> {
    this.state.set('loading');
    const loaded = await this.actions.attempt(async () => {
      const owners = await this.admin.owners();
      this.owners.set(owners);
      const owner = this.owner() ?? owners[0]?.owner ?? null;
      if (owner) await this.show(owner);
    });
    this.state.set(loaded ? 'ready' : 'error');
  }

  select(owner: string): Promise<boolean> {
    this.runs.close();
    return this.actions.attempt(() => this.show(owner));
  }

  private async show(owner: string): Promise<void> {
    this.owner.set(owner);
    const [workflows] = await Promise.all([
      this.admin.workflows(owner),
      this.runs.show(() => this.admin.runs(owner, { limit: RUN_PAGE_SIZE })),
    ]);
    this.workflows.set(workflows);
  }
}
