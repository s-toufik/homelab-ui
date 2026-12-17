import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { PreferencesStore } from '@shared/application/preferences.store';
import type { SwarmPhase } from '@shared/ui/swarm-avatar/swarm-avatar';
import { newId } from '@shared/utils/uuid';
import { AccessStore } from '@shell/application/access.store';
import {
  byRecent,
  isWaiting,
  replayed,
  summarized,
  titleOf,
  type Conversation,
  type ConversationSummary,
} from '../domain/agent-conversation';
import { SUPERVISOR, type AgentProfile } from '../domain/agent-directory';
import type { ChatMessage } from '../domain/chat-message';
import { NO_MODELS, type ModelListing } from '../domain/model-catalog';
import { APPROVE_REPLY, DROP_REPLY, pendingPlan } from '../domain/pending-plan';
import { applyStreamEvent, endStream } from '../domain/stream-reducer';
import { AgentApiService } from '../infrastructure/api/agent-api.service';
import { AgentDirectoryService } from '../infrastructure/api/agent-directory.service';
import { AgentModelsService } from '../infrastructure/api/agent-models.service';
import { ConversationApiService } from '../infrastructure/api/conversation-api.service';

@Injectable({ providedIn: 'root' })
export class AgentStore {
  private readonly api = inject(AgentApiService);
  private readonly conversationApi = inject(ConversationApiService);
  private readonly modelCatalog = inject(AgentModelsService);
  private readonly directoryService = inject(AgentDirectoryService);
  private readonly access = inject(AccessStore);
  private readonly preferences = inject(PreferencesStore);
  private readonly saved = this.preferences.preferences();
  private readonly all = signal<Conversation[]>([]);

  readonly agents = signal<AgentProfile[]>([]);
  readonly agentsError = signal<string | null>(null);
  readonly agentName = signal(this.saved.assistantAgent ?? SUPERVISOR);
  readonly agent = computed(() => this.agents().find((agent) => agent.name === this.agentName()));
  readonly modelListing = signal<ModelListing>(NO_MODELS);
  readonly modelsError = signal<string | null>(null);
  readonly modelNames = computed(() => this.modelListing().models.map((model) => model.name));
  readonly pinnedSteps = computed(() => this.modelListing().pinnedSteps);
  readonly modelName = signal(this.saved.assistantModel ?? '');
  readonly sessionId = signal(newId());
  readonly autoApprove = signal(this.saved.autoApprove);
  readonly draft = signal('');
  readonly isStreaming = signal(false);
  readonly requestError = signal<string | null>(null);

  readonly conversation = computed(() => this.all().find((c) => c.id === this.sessionId()) ?? null);
  readonly messages = computed<readonly ChatMessage[]>(() => this.conversation()?.messages ?? []);
  readonly conversations = computed(() => byRecent(this.all()));
  readonly waiting = computed(() => this.conversations().filter(isWaiting));
  readonly plan = computed(() => (this.isStreaming() ? null : pendingPlan(this.messages())));
  readonly canSend = computed(
    () => this.draft().trim().length > 0 && !this.isStreaming() && this.modelName() !== '',
  );

  readonly phase = computed<SwarmPhase>(() => {
    const last = [...this.messages()].reverse().find((message) => message.role === 'assistant');
    if (!this.isStreaming()) return last?.error ? 'error' : 'idle';
    if (last?.content) return 'final';
    if (last?.status && /execut|running|tool/i.test(last.status)) return 'executor';
    return 'thinking';
  });

  private abortController: AbortController | null = null;
  private directory: Promise<void> | null = null;

  constructor() {
    effect(() => {
      this.preferences.change({
        assistantAgent: this.agentName(),
        assistantModel: this.modelName() || null,
        autoApprove: this.autoApprove(),
      });
    });
  }

  loadDirectory(): Promise<void> {
    this.directory ??= this.directoryService.list().then(
      async (agents) => {
        this.agents.set(agents);
        this.agentsError.set(null);
        await this.loadConversations();
      },
      () => {
        this.directory = null;
        this.agentsError.set("Couldn't load the agents from the supervisor.");
      },
    );
    return this.directory;
  }

  async loadConversations(): Promise<void> {
    const agents = this.agents()
      .map((agent) => agent.name)
      .filter((name) => this.access.canUseAgent(name));
    const listed = await Promise.allSettled(
      agents.map((agent) => this.conversationApi.list(agent)),
    );
    listed.forEach((result, index) => {
      if (result.status === 'fulfilled') this.listed(agents[index], result.value);
    });
  }

  async loadAgents(): Promise<void> {
    this.directory = null;
    await this.loadDirectory();
    const agents = this.agents();
    if (agents.length && !agents.some((agent) => agent.name === this.agentName())) {
      this.newConversation(agents[0].name);
    }
    await this.loadModels();
  }

  async chooseAgent(name: string): Promise<void> {
    if (name === this.agentName() && this.messages().length === 0) return;
    this.newConversation(name);
    await this.loadModels();
  }

  async openConversation(id: string): Promise<void> {
    const conversation = this.all().find((c) => c.id === id);
    if (!conversation) return;
    this.abortController?.abort();
    this.sessionId.set(conversation.id);
    this.requestError.set(null);
    if (conversation.agent !== this.agentName()) {
      this.agentName.set(conversation.agent);
      await this.loadModels();
    }
    if (!conversation.loaded) await this.loadMessages(conversation);
  }

  async openAgent(name: string): Promise<void> {
    const latest = this.conversations().find((c) => c.agent === name);
    if (latest) await this.openConversation(latest.id);
    else {
      this.newConversation(name);
      await this.loadModels();
    }
  }

  newConversation(agent = this.agentName()): void {
    this.abortController?.abort();
    this.agentName.set(agent);
    this.sessionId.set(newId());
    this.requestError.set(null);
  }

  newSession(): void {
    this.newConversation();
  }

  async deleteConversation(id: string): Promise<void> {
    const conversation = this.all().find((c) => c.id === id);
    if (!conversation || this.isRunning(id)) return;
    if (id === this.sessionId()) this.newConversation();
    this.all.update((all) => all.filter((c) => c.id !== id));
    await this.forget([conversation]);
  }

  async deleteAll(agents: (agent: string) => boolean = () => true): Promise<void> {
    const removed = this.all().filter((c) => agents(c.agent) && !this.isRunning(c.id));
    if (removed.some((c) => c.id === this.sessionId())) this.newConversation();
    this.all.update((all) => all.filter((c) => !removed.includes(c)));
    await this.forget(removed);
  }

  async ask(agent: string, text: string): Promise<void> {
    this.newConversation(agent);
    await this.loadModels();
    await this.resend(text);
  }

  async approve(): Promise<void> {
    await this.resend(APPROVE_REPLY);
  }

  async dropPlan(): Promise<void> {
    await this.resend(DROP_REPLY);
  }

  async loadModels(): Promise<void> {
    try {
      const listing = await this.modelCatalog.list(this.agentName());
      this.modelListing.set(listing);
      this.modelsError.set(null);
      const names = listing.models.map((model) => model.name);
      if (!names.includes(this.modelName())) {
        this.modelName.set(names[0] ?? '');
      }
    } catch {
      this.modelListing.set(NO_MODELS);
      this.modelsError.set(`Couldn't load the models from the ${this.agentName()} agent.`);
    }
  }

  async send(): Promise<void> {
    const text = this.draft().trim();
    if (!text || this.isStreaming()) return;

    this.draft.set('');
    await this.dispatch(text);
  }

  async resend(text: string): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed || this.isStreaming()) return;

    await this.dispatch(trimmed);
  }

  cancel(): void {
    this.abortController?.abort();
  }

  private isRunning(id: string): boolean {
    return this.isStreaming() && id === this.sessionId();
  }

  private listed(agent: string, summaries: readonly ConversationSummary[]): void {
    this.all.update((all) => {
      const kept = new Map(all.map((c) => [c.id, c]));
      const fromServer = summaries.map((summary) => {
        const local = kept.get(summary.id);
        return local?.loaded ? local : summarized(summary);
      });
      const listedIds = new Set(summaries.map((summary) => summary.id));
      const unsaved = all.filter(
        (c) => c.agent === agent && !listedIds.has(c.id) && c.id === this.sessionId(),
      );
      return [...all.filter((c) => c.agent !== agent), ...fromServer, ...unsaved];
    });
  }

  private async loadMessages(conversation: Conversation): Promise<void> {
    try {
      const exchanges = await this.conversationApi.read(conversation.agent, conversation.id);
      this.replace(conversation.id, (current) => ({
        ...current,
        loaded: true,
        messages: replayed(exchanges, newId),
      }));
    } catch (error) {
      this.requestError.set((error as Error).message);
    }
  }

  private async forget(conversations: readonly Conversation[]): Promise<void> {
    const results = await Promise.allSettled(
      conversations.map((c) => this.conversationApi.delete(c.agent, c.id)),
    );
    if (results.some((result) => result.status === 'rejected')) {
      this.requestError.set("Couldn't delete every conversation: reload to see what is left.");
    }
  }

  private async dispatch(text: string): Promise<void> {
    this.requestError.set(null);
    const id = this.sessionId();
    const agent = this.agentName();
    this.addMessages(id, agent, [{ id: newId(), role: 'user', content: text, streaming: false }]);

    const assistantId = newId();
    this.addMessages(id, agent, [
      { id: assistantId, role: 'assistant', content: '', streaming: true },
    ]);

    this.abortController = new AbortController();
    this.isStreaming.set(true);

    try {
      const events = this.api.stream(
        agent,
        {
          message: text,
          model_name: this.modelName(),
          request_id: id,
          auto_approve: this.autoApprove(),
        },
        this.abortController.signal,
      );

      for await (const event of events) {
        this.updateMessage(assistantId, (message) => applyStreamEvent(message, event));
      }
    } catch (error) {
      const aborted = (error as Error).name === 'AbortError';
      if (!aborted) {
        this.requestError.set((error as Error).message);
      }
      this.updateMessage(assistantId, (message) =>
        endStream(message, aborted ? 'stopped' : 'answered'),
      );
    } finally {
      this.isStreaming.set(false);
      this.abortController = null;
    }
  }

  private addMessages(id: string, agent: string, added: ChatMessage[]): void {
    this.all.update((all) => {
      const existing = all.find((c) => c.id === id);
      const messages = [...(existing?.messages ?? []), ...added];
      const next: Conversation = {
        id,
        agent: existing?.agent ?? agent,
        title: existing && existing.messages.length ? existing.title : titleOf(messages),
        updatedAt: Date.now(),
        outcome: existing?.outcome ?? null,
        loaded: true,
        messages,
      };
      return existing ? all.map((c) => (c.id === id ? next : c)) : [...all, next];
    });
  }

  private replace(id: string, updater: (conversation: Conversation) => Conversation): void {
    this.all.update((all) => all.map((c) => (c.id === id ? updater(c) : c)));
  }

  private updateMessage(id: string, updater: (message: ChatMessage) => ChatMessage): void {
    this.all.update((all) =>
      all.map((conversation) =>
        conversation.messages.some((m) => m.id === id)
          ? {
              ...conversation,
              updatedAt: Date.now(),
              messages: conversation.messages.map((m) => (m.id === id ? updater(m) : m)),
            }
          : conversation,
      ),
    );
  }
}
