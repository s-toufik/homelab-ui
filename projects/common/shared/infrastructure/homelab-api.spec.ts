import { TestBed } from '@angular/core/testing';
import { provideSignedIn, TEST_TOKEN } from '@shared/testing/session.testing';
import { HomelabApi, HomelabApiError } from './homelab-api';
import { OidcSession } from './oidc-session';

function api(): HomelabApi {
  TestBed.configureTestingModule({ providers: provideSignedIn() });
  return TestBed.inject(HomelabApi);
}

describe('HomelabApi', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('signs every request with the access token and sends JSON bodies', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{"ok":true}'));
    vi.stubGlobal('fetch', fetch);

    const answer = await api().json<{ ok: boolean }>('/api/tasker/x', {
      method: 'POST',
      body: { name: 'demo' },
    });

    const init = fetch.mock.calls[0][1] as RequestInit;
    expect(answer).toEqual({ ok: true });
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['Authorization']).toBe(`Bearer ${TEST_TOKEN}`);
    expect(init.body).toBe('{"name":"demo"}');
  });

  it('ends the session on 401, refuses on 403 and reports other failures with their message', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(new Response('', { status: 401 }))
        .mockResolvedValueOnce(new Response('', { status: 403 }))
        .mockResolvedValueOnce(new Response('{"message":"already exists"}', { status: 409 })),
    );
    const client = api();

    const error = await client.json('/api/a').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HomelabApiError);
    expect((error as HomelabApiError).status).toBe(401);
    expect(TestBed.inject(OidcSession).expired()).toBe(true);
    await expect(client.json('/api/b')).rejects.toThrow("You don't have access to this.");
    await expect(client.json('/api/c')).rejects.toThrow('409: already exists');
  });

  it('reads the detail a FastAPI service answers, plain or from its validation errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(new Response('{"detail":"Run already settled"}', { status: 409 }))
        .mockResolvedValueOnce(
          new Response('{"detail":[{"msg":"Field required","loc":["body","name"]}]}', {
            status: 422,
          }),
        ),
    );
    const client = api();

    await expect(client.json('/api/a')).rejects.toThrow('409: Run already settled');
    await expect(client.json('/api/b')).rejects.toThrow('422: Field required');
  });

  it("checks a service's readiness without a token", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 200 }))
      .mockRejectedValueOnce(new TypeError('offline'));
    vi.stubGlobal('fetch', fetch);
    const client = api();

    expect(await client.isReady('/api/kitchen')).toBe(true);
    expect(await client.isReady('/api/kitchen')).toBe(false);
    expect(fetch.mock.calls[0][0]).toBe('/api/kitchen/actuator/health/readiness');
    expect((fetch.mock.calls[0][1] as RequestInit).headers).toBeUndefined();
  });
});
