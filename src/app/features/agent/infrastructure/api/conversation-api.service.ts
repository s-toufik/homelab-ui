import { Injectable, inject } from '@angular/core';
import { HomelabApi } from '@shared/infrastructure/homelab-api';
import type { ConversationSummary, ReplayedExchange } from '../../domain/agent-conversation';
import type { StreamEventType } from '../../domain/stream-event';
import { agentPath } from './agent-path';

const TIMEOUT_MS = 8000;

interface SummaryBody {
  readonly id: string;
  readonly title: string;
  readonly updated_at: string;
  readonly outcome: string | null;
}

interface ExchangeBody {
  readonly request: string;
  readonly stopped: boolean;
  readonly events: readonly {
    type: StreamEventType;
    content: string;
    metadata: Record<string, string>;
  }[];
}

interface ConversationBody extends SummaryBody {
  readonly exchanges: readonly ExchangeBody[];
}

@Injectable({ providedIn: 'root' })
export class ConversationApiService {
  private readonly api = inject(HomelabApi);

  async list(agent: string): Promise<ConversationSummary[]> {
    const body = await this.api.json<{ conversations: SummaryBody[] }>(conversationsPath(agent), {
      timeoutMs: TIMEOUT_MS,
    });
    return body.conversations.map((summary) => toSummary(agent, summary));
  }

  async read(agent: string, id: string): Promise<ReplayedExchange[]> {
    const body = await this.api.json<ConversationBody>(conversationsPath(agent, id), {
      timeoutMs: TIMEOUT_MS,
    });
    return body.exchanges.map((exchange) => ({
      request: exchange.request,
      stopped: exchange.stopped,
      events: exchange.events.map((event) => ({
        type: event.type,
        content: event.content,
        metadata: event.metadata,
      })),
    }));
  }

  async delete(agent: string, id: string): Promise<void> {
    await this.api.send(conversationsPath(agent, id), { method: 'DELETE' });
  }
}

function conversationsPath(agent: string, id?: string): string {
  const conversation = id === undefined ? '' : `/${encodeURIComponent(id)}`;
  return agentPath(agent, `/v1/conversations${conversation}`);
}

function toSummary(agent: string, body: SummaryBody): ConversationSummary {
  return {
    id: body.id,
    agent,
    title: body.title,
    updatedAt: Date.parse(body.updated_at),
    outcome: body.outcome,
  };
}
