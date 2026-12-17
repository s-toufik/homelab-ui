import { Injectable, inject, signal } from '@angular/core';
import type { AgentActivity } from '../domain/agent-activity';
import { AgentActivityService } from '../infrastructure/api/agent-activity.service';

export const ACTIVITY_POLL_MS = 5000;

@Injectable({ providedIn: 'root' })
export class AgentActivityStore {
  private readonly service = inject(AgentActivityService);

  readonly activity = signal<ReadonlyMap<string, AgentActivity>>(new Map());

  watch(agents: () => readonly string[]): () => void {
    const poll = () => {
      if (globalThis.document?.visibilityState !== 'hidden') void this.refresh(agents());
    };
    poll();
    const timer = setInterval(poll, ACTIVITY_POLL_MS);
    return () => clearInterval(timer);
  }

  async refresh(agents: readonly string[]): Promise<void> {
    const read = await Promise.allSettled(agents.map((agent) => this.service.read(agent)));
    const activity = new Map<string, AgentActivity>();
    read.forEach((result, index) => {
      if (result.status === 'fulfilled') activity.set(agents[index], result.value);
    });
    this.activity.set(activity);
  }
}
