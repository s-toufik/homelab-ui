import { TestBed } from '@angular/core/testing';
import { provideSignedIn } from '@shared/testing/session.testing';
import { ConversationApiService } from './conversation-api.service';

function service(): ConversationApiService {
  TestBed.configureTestingModule({ providers: provideSignedIn() });
  return TestBed.inject(ConversationApiService);
}

describe('ConversationApiService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lists the conversations an agent keeps for the person', async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          conversations: [
            {
              id: 'c1',
              title: 'soup?',
              created_at: '2026-12-17T09:00:00Z',
              updated_at: '2026-12-17T09:30:00Z',
              outcome: 'awaiting_approval',
            },
          ],
        }),
      ),
    );
    vi.stubGlobal('fetch', fetch);

    const listed = await service().list('kitchen');

    expect(fetch.mock.calls[0][0]).toBe('/api/agents/kitchen/v1/conversations');
    expect(listed).toEqual([
      {
        id: 'c1',
        agent: 'kitchen',
        title: 'soup?',
        updatedAt: Date.parse('2026-12-17T09:30:00Z'),
        outcome: 'awaiting_approval',
      },
    ]);
  });

  it('reads the exchanges of one conversation and deletes it', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'c 1',
            title: 'soup?',
            updated_at: '2026-12-17T09:30:00Z',
            outcome: null,
            exchanges: [
              {
                request: 'soup?',
                asked_at: '2026-12-17T09:30:00Z',
                stopped: true,
                events: [{ type: 'error', content: 'boom', metadata: {} }],
              },
            ],
          }),
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    const conversations = service();

    const exchanges = await conversations.read('kitchen', 'c 1');
    await conversations.delete('kitchen', 'c 1');

    expect(exchanges).toEqual([
      {
        request: 'soup?',
        stopped: true,
        events: [{ type: 'error', content: 'boom', metadata: {} }],
      },
    ]);
    expect(fetch.mock.calls.map(([url, init]) => [url, (init as RequestInit).method])).toEqual([
      ['/api/agents/kitchen/v1/conversations/c%201', 'GET'],
      ['/api/agents/kitchen/v1/conversations/c%201', 'DELETE'],
    ]);
  });
});
