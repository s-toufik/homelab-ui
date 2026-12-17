import { Injectable, inject } from '@angular/core';
import type { AgentRequestBody } from '../../domain/agent-request';
import type { StreamEvent, StreamEventType } from '../../domain/stream-event';
import { HomelabApi } from '@shared/infrastructure/homelab-api';
import { agentPath } from './agent-path';

@Injectable({ providedIn: 'root' })
export class AgentApiService {
  private readonly api = inject(HomelabApi);

  async *stream(
    agent: string,
    body: AgentRequestBody,
    signal: AbortSignal,
  ): AsyncGenerator<StreamEvent> {
    const response = await this.api.send(agentPath(agent, '/v1/api2a'), {
      method: 'POST',
      body,
      accept: 'text/event-stream',
      signal,
      timeoutMs: null,
    });

    if (!response.body) {
      throw new Error(`Agent request failed (${response.status})`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let boundary = buffer.indexOf('\n\n');
      while (boundary !== -1) {
        const frame = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);

        const event = parseFrame(frame);
        if (event) yield event;

        boundary = buffer.indexOf('\n\n');
      }
    }
  }
}

function parseFrame(frame: string): StreamEvent | null {
  let eventType = '';
  let dataLine = '';

  for (const line of frame.split('\n')) {
    if (line.startsWith('event:')) {
      eventType = line.slice('event:'.length).trim();
    } else if (line.startsWith('data:')) {
      dataLine += line.slice('data:'.length).trim();
    }
  }

  if (!dataLine) return null;

  const payload = JSON.parse(dataLine);
  return {
    type: (eventType || payload.message_status) as StreamEventType,
    content: payload.content ?? '',
    sessionId: payload.session_id,
    metadata: payload.metadata,
  };
}
