import { Injectable, inject } from '@angular/core';
import { isSettled, type Run, type RunDetail, type RunDraft } from '../domain/run';
import { RUN_REPOSITORY, TASKER_WAIT, WORKFLOW_REPOSITORY } from './tasker-tokens';

const POLL_INTERVAL_MS = 1500;
const FOLLOW_LIMIT_MS = 20 * 60_000;

export class RunStillGoingError extends Error {
  constructor() {
    super('The run is still going: follow it on the Events page.');
    this.name = 'RunStillGoingError';
  }
}

@Injectable({ providedIn: 'root' })
export class RunLauncher {
  private readonly workflows = inject(WORKFLOW_REPOSITORY);
  private readonly runs = inject(RUN_REPOSITORY);
  private readonly wait = inject(TASKER_WAIT);

  runSaved(workflowId: string): Promise<Run> {
    return this.workflows.run(workflowId);
  }

  runDraft(draft: RunDraft): Promise<Run> {
    return this.runs.start(draft);
  }

  async *follow(runId: string): AsyncGenerator<RunDetail> {
    for (let elapsed = 0; elapsed <= FOLLOW_LIMIT_MS; elapsed += POLL_INTERVAL_MS) {
      const detail = await this.runs.get(runId);
      yield detail;
      if (isSettled(detail.status)) return;
      await this.wait(POLL_INTERVAL_MS);
    }
    throw new RunStillGoingError();
  }

  cancel(runId: string): Promise<Run> {
    return this.runs.cancel(runId);
  }
}
