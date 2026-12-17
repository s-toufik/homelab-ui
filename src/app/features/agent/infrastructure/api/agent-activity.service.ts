import { Injectable, inject } from '@angular/core';
import { HomelabApi } from '@shared/infrastructure/homelab-api';
import type { AgentActivity } from '../../domain/agent-activity';
import { agentPath } from './agent-path';

const TIMEOUT_MS = 4000;

interface ActivityBody {
  readonly turns: number;
  readonly delegations: readonly { to: string; count: number }[];
}

@Injectable({ providedIn: 'root' })
export class AgentActivityService {
  private readonly api = inject(HomelabApi);

  async read(agent: string): Promise<AgentActivity> {
    const body = await this.api.json<ActivityBody>(agentPath(agent, '/v1/activity'), {
      timeoutMs: TIMEOUT_MS,
    });
    return {
      turns: body.turns,
      delegations: body.delegations.map(({ to, count }) => ({ to, count })),
    };
  }
}
