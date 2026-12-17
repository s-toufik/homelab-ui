import { applyProgress, emptyProgress, parseProgress, settle, type RunEnd } from './agent-progress';
import { answerMetadata } from './answer-metadata';
import type { ChatMessage } from './chat-message';
import { AWAITING_APPROVAL, withoutApprovalPrompt } from './pending-plan';
import type { StreamEvent } from './stream-event';

export function applyStreamEvent(message: ChatMessage, event: StreamEvent): ChatMessage {
  switch (event.type) {
    case 'token':
      return { ...message, content: message.content + event.content };
    case 'status':
      return { ...message, status: event.content };
    case 'progress': {
      const progress = parseProgress(event.content);
      return progress
        ? { ...message, progress: applyProgress(message.progress ?? emptyProgress(), progress) }
        : message;
    }
    case 'final':
      return {
        ...message,
        content:
          event.metadata?.['outcome'] === AWAITING_APPROVAL
            ? withoutApprovalPrompt(event.content)
            : event.content,
        metadata: answerMetadata(event.metadata),
        status: undefined,
      };
    case 'error':
      return {
        ...message,
        error: event.content,
        status: undefined,
        streaming: false,
        progress: message.progress ? settle(message.progress, 'stopped') : undefined,
      };
    case 'complete':
      return endStream(message, 'answered');
  }
}

export function endStream(message: ChatMessage, end: RunEnd): ChatMessage {
  return {
    ...message,
    streaming: false,
    status: undefined,
    progress:
      message.streaming && message.progress ? settle(message.progress, end) : message.progress,
  };
}
