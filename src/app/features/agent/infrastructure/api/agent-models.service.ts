import { Injectable, inject } from '@angular/core';
import { HomelabApi } from '@shared/infrastructure/homelab-api';
import type { ModelListing } from '../../domain/model-catalog';
import { SUPERVISOR } from '../../domain/agent-directory';
import { agentPath } from './agent-path';

const TIMEOUT_MS = 4000;

interface ModelListResponse {
  models: { name: string; context_tokens: number; max_output_tokens: number; thinking: boolean }[];
  pinned_steps: Record<string, string>;
}

@Injectable({ providedIn: 'root' })
export class AgentModelsService {
  private readonly api = inject(HomelabApi);

  async list(agent: string = SUPERVISOR): Promise<ModelListing> {
    const body = await this.api.json<ModelListResponse>(agentPath(agent, '/v1/models'), {
      timeoutMs: TIMEOUT_MS,
    });
    return {
      models: body.models.map((model) => ({
        name: model.name,
        contextTokens: model.context_tokens,
        maxOutputTokens: model.max_output_tokens,
        thinking: model.thinking,
      })),
      pinnedSteps: body.pinned_steps ?? {},
    };
  }
}
