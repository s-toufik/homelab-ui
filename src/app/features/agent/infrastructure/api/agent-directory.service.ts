import { Injectable, inject } from '@angular/core';
import { HomelabApi } from '@shared/infrastructure/homelab-api';
import { SUPERVISOR, type AgentProfile } from '../../domain/agent-directory';
import { agentPath } from './agent-path';

const TIMEOUT_MS = 4000;

interface AgentListResponse {
  agents: { name: string; description: string; skills: AgentProfile['skills'] }[];
}

@Injectable({ providedIn: 'root' })
export class AgentDirectoryService {
  private readonly api = inject(HomelabApi);

  async list(): Promise<AgentProfile[]> {
    const body = await this.api.json<AgentListResponse>(agentPath(SUPERVISOR, '/v1/agents'), {
      timeoutMs: TIMEOUT_MS,
    });
    return body.agents.map((agent) => ({
      name: agent.name,
      description: agent.description,
      skills: agent.skills.map(({ id, name, description }) => ({ id, name, description })),
    }));
  }
}
