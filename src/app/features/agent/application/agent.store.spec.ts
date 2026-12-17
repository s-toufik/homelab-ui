import { TestBed } from '@angular/core/testing';
import { OidcSession } from '@shared/infrastructure/oidc-session';
import { preferencesFixture, type PreferencesFixture } from '@shared/testing/preferences.testing';
import { provideSignedIn } from '@shared/testing/session.testing';
import type { ConversationSummary, ReplayedExchange } from '../domain/agent-conversation';
import type { AgentRequestBody } from '../domain/agent-request';
import type { ModelListing } from '../domain/model-catalog';
import type { StreamEvent } from '../domain/stream-event';
import { AgentApiService } from '../infrastructure/api/agent-api.service';
import { AgentDirectoryService } from '../infrastructure/api/agent-directory.service';
import { AgentModelsService } from '../infrastructure/api/agent-models.service';
import { ConversationApiService } from '../infrastructure/api/conversation-api.service';
import { AgentStore } from './agent.store';

class FakeConversations {
  readonly deleted: string[] = [];

  constructor(
    private readonly summaries: Record<string, ConversationSummary[]> = {},
    private readonly exchanges: Record<string, ReplayedExchange[]> = {},
  ) {}

  async list(agent: string): Promise<ConversationSummary[]> {
    return this.summaries[agent] ?? [];
  }

  async read(_agent: string, id: string): Promise<ReplayedExchange[]> {
    return this.exchanges[id] ?? [];
  }

  async delete(agent: string, id: string): Promise<void> {
    this.deleted.push(`${agent}/${id}`);
  }
}

function storeStreaming(
  events: StreamEvent[],
  seen: (store: AgentStore) => void = () => {},
  bodies: AgentRequestBody[] = [],
  agents: string[] = [],
) {
  const api = {
    async *stream(agent: string, body: AgentRequestBody): AsyncGenerator<StreamEvent> {
      agents.push(agent);
      bodies.push(body);
      for (const event of events) {
        yield event;
        seen(store);
      }
    },
  };
  TestBed.configureTestingModule({ providers: [{ provide: AgentApiService, useValue: api }] });
  const store = TestBed.inject(AgentStore);
  return store;
}

const event = (type: StreamEvent['type'], content = ''): StreamEvent => ({ type, content });

describe('AgentStore', () => {
  let preferences: PreferencesFixture;
  let conversations: FakeConversations;

  beforeEach(() => {
    preferences = preferencesFixture();
    conversations = new FakeConversations();
    TestBed.configureTestingModule({
      providers: [
        provideSignedIn(),
        ...preferences.providers,
        { provide: ConversationApiService, useValue: conversations },
      ],
    });
  });

  it('shows each status while streaming and clears it once the reply settles', async () => {
    const statuses: (string | undefined)[] = [];
    const store = storeStreaming(
      [
        event('status', 'Understanding your request'),
        event('status', 'Running file_reader'),
        event('token', 'There are '),
        event('token', '42 rows.'),
        event('final', 'There are 42 rows.'),
        event('complete'),
      ],
      (current) => statuses.push(current.messages().at(-1)?.status),
    );
    store.draft.set('count the rows');

    await store.send();

    expect(statuses.slice(0, 2)).toEqual(['Understanding your request', 'Running file_reader']);
    const reply = store.messages().at(-1)!;
    expect(reply).toMatchObject({ content: 'There are 42 rows.', streaming: false });
    expect(reply.status).toBeUndefined();
  });

  it('shows the agents it was waiting on as stopped, not answered, after a cancel', async () => {
    const api = {
      async *stream(): AsyncGenerator<StreamEvent> {
        yield event('progress', '{"kind":"agent","path":[],"name":"kitchen","state":"working"}');
        throw new DOMException('The user aborted a request.', 'AbortError');
      },
    };
    TestBed.configureTestingModule({ providers: [{ provide: AgentApiService, useValue: api }] });
    const store = TestBed.inject(AgentStore);
    store.draft.set('salad please');

    await store.send();

    const reply = store.messages().at(-1)!;
    expect(reply.streaming).toBe(false);
    expect(reply.progress?.state).toBe('stopped');
    expect(reply.progress?.agents[0].state).toBe('stopped');
    expect(store.requestError()).toBeNull();
  });

  it('replaces the bubble with the final content', async () => {
    const store = storeStreaming([
      event('token', 'draft'),
      event('final', 'The accepted answer.'),
      event('complete'),
    ]);
    store.draft.set('hello');

    await store.send();

    expect(store.messages().at(-1)!.content).toBe('The accepted answer.');
  });

  it('keeps everything the final event reports about the answer', async () => {
    const store = storeStreaming([
      {
        type: 'final',
        content: 'Done.',
        metadata: { elapsed_time: '4s', input_tokens: '1200', a_new_field: 'shown too' },
      },
      event('complete'),
    ]);
    store.draft.set('hello');

    await store.send();

    expect(store.messages().at(-1)!.metadata).toEqual({
      elapsed_time: '4s',
      input_tokens: '1200',
      a_new_field: 'shown too',
    });
  });

  it('sends the auto-approve choice with each message', async () => {
    const bodies: AgentRequestBody[] = [];
    const store = storeStreaming([event('complete')], () => {}, bodies);

    store.draft.set('first');
    await store.send();
    store.autoApprove.set(true);
    store.draft.set('second');
    await store.send();

    expect(bodies.map((body) => body.auto_approve)).toEqual([false, true]);
  });

  it('shows an error under the bubble and stops streaming', async () => {
    const store = storeStreaming([
      event('status', 'Understanding your request'),
      event('error', 'Traceback: boom'),
      event('complete'),
    ]);
    store.draft.set('hello');

    await store.send();

    const reply = store.messages().at(-1)!;
    expect(reply.error).toBe('Traceback: boom');
    expect(reply.status).toBeUndefined();
    expect(reply.streaming).toBe(false);
  });

  describe('models', () => {
    const listing: ModelListing = {
      models: [
        { name: 'first', contextTokens: 1, maxOutputTokens: 1, thinking: false },
        { name: 'second', contextTokens: 1, maxOutputTokens: 1, thinking: true },
      ],
      pinnedSteps: { act: 'second' },
    };

    function storeListing(list: () => Promise<ModelListing>): AgentStore {
      TestBed.configureTestingModule({
        providers: [{ provide: AgentModelsService, useValue: { list } }],
      });
      return TestBed.inject(AgentStore);
    }

    it('loads the models and picks the first one', async () => {
      const store = storeListing(async () => listing);

      await store.loadModels();

      expect(store.modelNames()).toEqual(['first', 'second']);
      expect(store.pinnedSteps()).toEqual({ act: 'second' });
      expect(store.modelName()).toBe('first');
    });

    it('keeps the chosen model when the agent still offers it', async () => {
      const store = storeListing(async () => listing);
      store.modelName.set('second');

      await store.loadModels();

      expect(store.modelName()).toBe('second');
    });

    it('reports a failure and cannot send without a model', async () => {
      const store = storeListing(() => Promise.reject(new Error('down')));
      store.draft.set('hello');

      await store.loadModels();

      expect(store.modelsError()).toContain("Couldn't load");
      expect(store.canSend()).toBe(false);
    });
  });

  describe('preferences', () => {
    it('starts from the saved agent, model and auto-approve choice', () => {
      const saved = preferencesFixture({
        assistantAgent: 'kitchen',
        assistantModel: 'second',
        autoApprove: true,
      });
      TestBed.configureTestingModule({ providers: saved.providers });

      const store = TestBed.inject(AgentStore);

      expect([store.agentName(), store.modelName(), store.autoApprove()]).toEqual([
        'kitchen',
        'second',
        true,
      ]);
    });

    it('saves a change as soon as it is made', () => {
      const store = TestBed.inject(AgentStore);
      TestBed.tick();

      store.modelName.set('big-model');
      store.autoApprove.set(true);
      TestBed.tick();

      expect(preferences.api.changes).toEqual([
        { assistantAgent: 'supervisor' },
        { assistantModel: 'big-model', autoApprove: true },
      ]);
    });
  });

  describe('agents', () => {
    const agents = [
      { name: 'supervisor', description: 'the supervisor', skills: [] },
      { name: 'observation', description: 'the observation agent', skills: [] },
    ];
    const listing: ModelListing = {
      models: [{ name: 'm', contextTokens: 1, maxOutputTokens: 1, thinking: false }],
      pinnedSteps: {},
    };

    function storeWith(list: () => Promise<typeof agents>, modelsOf: string[] = []): AgentStore {
      TestBed.configureTestingModule({
        providers: [
          { provide: AgentDirectoryService, useValue: { list } },
          {
            provide: AgentModelsService,
            useValue: {
              list: async (agent: string) => {
                modelsOf.push(agent);
                return listing;
              },
            },
          },
        ],
      });
      return TestBed.inject(AgentStore);
    }

    it('lists the agents and loads the models of the chosen one', async () => {
      const modelsOf: string[] = [];
      const store = storeWith(async () => agents, modelsOf);

      await store.loadAgents();

      expect(store.agents().map((agent) => agent.name)).toEqual(['supervisor', 'observation']);
      expect(store.agent()?.description).toBe('the supervisor');
      expect(modelsOf).toEqual(['supervisor']);
    });

    it('starts a new conversation with the agent it switches to', async () => {
      const modelsOf: string[] = [];
      const store = storeWith(async () => agents, modelsOf);
      await store.loadAgents();
      const before = store.sessionId();

      await store.chooseAgent('observation');

      expect(store.agentName()).toBe('observation');
      expect(store.sessionId()).not.toBe(before);
      expect(modelsOf).toEqual(['supervisor', 'observation']);
    });

    it('falls back to the first agent when the saved one is gone', async () => {
      TestBed.configureTestingModule({
        providers: preferencesFixture({ assistantAgent: 'kitchen' }).providers,
      });
      const store = storeWith(async () => agents);

      await store.loadAgents();

      expect(store.agentName()).toBe('supervisor');
    });

    it('still loads the models when the supervisor cannot list the agents', async () => {
      const modelsOf: string[] = [];
      const store = storeWith(() => Promise.reject(new Error('down')), modelsOf);

      await store.loadAgents();

      expect(store.agentsError()).toContain("Couldn't load the agents");
      expect(modelsOf).toEqual(['supervisor']);
    });

    it('sends each message to the chosen agent', async () => {
      const sentTo: string[] = [];
      const store = storeStreaming([event('complete')], () => {}, [], sentTo);
      store.agentName.set('observation');
      store.modelName.set('m');
      store.draft.set('hi');

      await store.send();

      expect(sentTo).toEqual(['observation']);
    });
  });

  describe('conversations', () => {
    function withAnswer(final: StreamEvent) {
      const sentBodies: AgentRequestBody[] = [];
      const store = storeStreaming([final, event('complete')], () => {}, sentBodies);
      store.modelName.set('m');
      return { store, sentBodies };
    }

    it('keeps each conversation with its agent, and opens it again', async () => {
      const { store } = withAnswer(event('final', 'Pasta.'));
      store.newConversation('kitchen');
      store.draft.set('dinner?');
      await store.send();
      const kitchen = store.sessionId();

      store.newConversation('travel');
      expect(store.messages()).toEqual([]);
      await store.openConversation(kitchen);

      expect(store.agentName()).toBe('kitchen');
      expect(store.messages().map((m) => m.content)).toEqual(['dinner?', 'Pasta.']);
      expect(store.conversations().map((c) => [c.agent, c.title])).toEqual([
        ['kitchen', 'dinner?'],
      ]);
    });

    it('shows a plan waiting for approval without the reply instructions, and answers it', async () => {
      const { store, sentBodies } = withAnswer({
        type: 'final',
        content:
          'For four:\n1. Pick dinners\n\n---\nReply **yes** to approve the plan, **Drop plan** to cancel.',
        metadata: { outcome: 'awaiting_approval' },
      });
      store.draft.set('plan dinners');
      await store.send();

      expect(store.plan()?.steps).toEqual(['Pick dinners']);
      expect(store.messages().at(-1)!.content).toBe('For four:\n1. Pick dinners');
      expect(store.waiting().length).toBe(1);

      await store.approve();
      await store.dropPlan();
      expect(sentBodies.slice(1).map((body) => body.message)).toEqual(['yes', 'Drop plan']);
      expect(new Set(sentBodies.map((body) => body.request_id)).size).toBe(1);
    });

    it('lists the conversations kept by each agent the person may use', async () => {
      const listed = new FakeConversations({
        kitchen: [summary('k1', 'kitchen', 'soup?', 'awaiting_approval')],
        coding: [summary('c1', 'coding', 'fix it', null)],
      });
      const store = signedInWith(['agent:kitchen'], listed);

      await store.loadDirectory();

      expect(store.conversations().map((c) => [c.agent, c.title])).toEqual([['kitchen', 'soup?']]);
      expect(store.waiting().map((c) => c.id)).toEqual(['k1']);
    });

    it('replays a kept conversation when it is opened', async () => {
      const listed = new FakeConversations(
        { kitchen: [summary('k1', 'kitchen', 'soup?', 'answered')] },
        {
          k1: [
            {
              request: 'soup?',
              stopped: false,
              events: [
                event('progress', '{"kind":"agent","path":[],"name":"chef","state":"working"}'),
                { type: 'final', content: 'Leek soup.', metadata: { outcome: 'answered' } },
              ],
            },
            { request: 'and dessert?', stopped: true, events: [] },
          ],
        },
      );
      const store = signedInWith(['agent:kitchen'], listed);
      await store.loadDirectory();

      await store.openConversation('k1');

      expect(store.agentName()).toBe('kitchen');
      const messages = store.messages();
      expect(messages.map((m) => [m.role, m.content, m.streaming])).toEqual([
        ['user', 'soup?', false],
        ['assistant', 'Leek soup.', false],
        ['user', 'and dessert?', false],
        ['assistant', '', false],
      ]);
      expect(messages[1].metadata).toEqual({ outcome: 'answered' });
      expect(messages[1].progress?.agents[0].state).toBe('answered');
    });
  });

  function summary(
    id: string,
    agent: string,
    title: string,
    outcome: string | null,
  ): ConversationSummary {
    return { id, agent, title, updatedAt: 1, outcome };
  }

  function signedInWith(roles: string[], listed: FakeConversations): AgentStore {
    TestBed.configureTestingModule({
      providers: [
        { provide: ConversationApiService, useValue: listed },
        {
          provide: AgentDirectoryService,
          useValue: {
            list: async () =>
              ['supervisor', 'kitchen', 'coding'].map((name) => ({
                name,
                description: name,
                skills: [],
              })),
          },
        },
      ],
    });
    TestBed.inject(OidcSession).roles.set(roles);
    return TestBed.inject(AgentStore);
  }

  describe('deleting', () => {
    it('deletes one conversation, or all of them', async () => {
      const store = storeStreaming([event('final', 'ok'), event('complete')]);
      store.modelName.set('m');
      store.newConversation('kitchen');
      store.draft.set('soup?');
      await store.send();
      const kitchen = store.sessionId();
      store.newConversation('travel');
      store.draft.set('Lisbon?');
      await store.send();

      await store.deleteConversation(kitchen);
      expect(store.conversations().map((c) => c.agent)).toEqual(['travel']);

      await store.deleteAll();
      expect(store.conversations()).toEqual([]);
      expect(store.messages()).toEqual([]);
      expect(conversations.deleted).toEqual([
        `kitchen/${kitchen}`,
        expect.stringMatching(/^travel\//),
      ]);
    });

    it('keeps the conversations of the agents a person cannot use when they delete all', async () => {
      const store = storeStreaming([event('final', 'ok'), event('complete')]);
      store.modelName.set('m');
      for (const agent of ['kitchen', 'coding']) {
        store.newConversation(agent);
        store.draft.set('hi');
        await store.send();
      }
      await store.deleteAll((agent) => agent === 'kitchen');
      expect(store.conversations().map((c) => c.agent)).toEqual(['coding']);
    });
  });
});
