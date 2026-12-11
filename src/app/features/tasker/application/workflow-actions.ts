import { signal } from '@angular/core';
import { replaceById, withoutId } from '@shared/utils/by-id';
import type { WorkflowSummary } from '../domain/workflow';
import type { TaskerControls } from './tasker-controls';

export class WorkflowActions {
  readonly workflows = signal<readonly WorkflowSummary[]>([]);
  readonly error = signal<string | null>(null);

  constructor(private readonly controls: TaskerControls) {}

  pause(workflow: WorkflowSummary): Promise<boolean> {
    return this.attempt(async () => this.replace(await this.controls.pause(workflow)));
  }

  resume(workflow: WorkflowSummary): Promise<boolean> {
    return this.attempt(async () => this.replace(await this.controls.resume(workflow)));
  }

  archive(workflow: WorkflowSummary): Promise<boolean> {
    return this.attempt(async () => {
      const archived = await this.controls.archive(workflow);
      if (archived) this.replace(archived);
    });
  }

  async remove(workflow: WorkflowSummary): Promise<boolean> {
    let removed = false;
    const done = await this.attempt(async () => {
      removed = await this.controls.remove(workflow);
      if (removed) this.workflows.update((workflows) => withoutId(workflows, workflow.id));
    });
    return done && removed;
  }

  async attempt(action: () => Promise<void>): Promise<boolean> {
    this.error.set(null);
    try {
      await action();
      return true;
    } catch (error) {
      this.error.set((error as Error).message);
      return false;
    }
  }

  private replace(workflow: WorkflowSummary): void {
    this.workflows.update((workflows) => replaceById(workflows, workflow));
  }
}
