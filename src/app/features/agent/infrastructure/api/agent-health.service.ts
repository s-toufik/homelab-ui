import { Injectable, inject } from '@angular/core';
import { HomelabApi } from '@shared/infrastructure/homelab-api';
import { SUPERVISOR } from '../../domain/agent-directory';
import { agentPath } from './agent-path';

@Injectable({ providedIn: 'root' })
export class AgentHealthService {
  private readonly api = inject(HomelabApi);

  isReady(agent: string = SUPERVISOR): Promise<boolean> {
    return this.api.isReady(agentPath(agent));
  }
}
