import { signal } from '@angular/core';
import { replaceById } from '@shared/utils/by-id';
import { isSettled, type Run, type RunDetail } from '../domain/run';
import type { RunRepository } from '../domain/repositories';
import type { TaskerControls } from './tasker-controls';

export class RunList {
  readonly runs = signal<readonly Run[]>([]);
  readonly selected = signal<RunDetail | null>(null);
  readonly error = signal<string | null>(null);

  constructor(
    private readonly repository: RunRepository,
    private readonly controls: TaskerControls,
  ) {}

  active(): boolean {
    const selected = this.selected();
    return (
      this.runs().some((run) => !isSettled(run.status)) ||
      (selected !== null && !isSettled(selected.status))
    );
  }

  async show(load: () => Promise<Run[]>): Promise<void> {
    try {
      this.runs.set(await load());
      this.error.set(null);
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }

  async open(run: Run): Promise<void> {
    if (this.selected()?.id === run.id) {
      this.selected.set(null);
      return;
    }
    await this.openById(run.id);
  }

  async openById(runId: string): Promise<void> {
    try {
      this.selected.set(await this.repository.get(runId));
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }

  close(): void {
    this.selected.set(null);
  }

  async cancel(run: Run): Promise<void> {
    try {
      const cancelled = await this.controls.cancelRun(run);
      if (!cancelled) return;
      this.runs.update((runs) => replaceById(runs, cancelled));
      await this.refreshSelected();
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }

  async refreshSelected(): Promise<void> {
    const selected = this.selected();
    if (!selected) return;
    try {
      this.selected.set(await this.repository.get(selected.id));
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
