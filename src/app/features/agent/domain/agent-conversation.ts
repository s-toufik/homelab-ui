import type { ChatMessage } from './chat-message';
import { AWAITING_APPROVAL, isAwaitingApproval } from './pending-plan';
import { applyStreamEvent, endStream } from './stream-reducer';
import type { StreamEvent } from './stream-event';

export interface Conversation {
  readonly id: string;
  readonly agent: string;
  readonly title: string;
  readonly updatedAt: number;
  readonly outcome: string | null;
  readonly loaded: boolean;
  readonly messages: readonly ChatMessage[];
}

export interface ConversationSummary {
  readonly id: string;
  readonly agent: string;
  readonly title: string;
  readonly updatedAt: number;
  readonly outcome: string | null;
}

export interface ReplayedExchange {
  readonly request: string;
  readonly stopped: boolean;
  readonly events: readonly StreamEvent[];
}

const TITLE_LENGTH = 60;

export function titleOf(messages: readonly ChatMessage[]): string {
  const first = messages.find((message) => message.role === 'user')?.content.trim();
  if (!first) return 'New conversation';
  const line = first.split('\n')[0];
  return line.length > TITLE_LENGTH ? `${line.slice(0, TITLE_LENGTH).trimEnd()}…` : line;
}

export function summarized(summary: ConversationSummary): Conversation {
  return { ...summary, loaded: false, messages: [] };
}

export function isWaiting(conversation: Conversation): boolean {
  return conversation.loaded
    ? isAwaitingApproval(conversation.messages.at(-1))
    : conversation.outcome === AWAITING_APPROVAL;
}

export function byRecent(conversations: readonly Conversation[]): Conversation[] {
  return [...conversations]
    .filter((conversation) => !conversation.loaded || conversation.messages.length > 0)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function replayed(
  exchanges: readonly ReplayedExchange[],
  newId: () => string,
): ChatMessage[] {
  return exchanges.flatMap((exchange) => {
    const asked: ChatMessage = {
      id: newId(),
      role: 'user',
      content: exchange.request,
      streaming: false,
    };
    const answer = exchange.events.reduce(applyStreamEvent, {
      id: newId(),
      role: 'assistant',
      content: '',
      streaming: true,
    } satisfies ChatMessage);
    return [asked, endStream(answer, exchange.stopped ? 'stopped' : 'answered')];
  });
}
