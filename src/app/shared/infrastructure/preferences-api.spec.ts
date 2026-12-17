import { TestBed } from '@angular/core/testing';
import { provideSignedIn } from '@shared/testing/session.testing';
import { PREFERENCES_URL, PreferencesApi } from './preferences-api';

function api(): PreferencesApi {
  TestBed.configureTestingModule({ providers: provideSignedIn() });
  return TestBed.inject(PreferencesApi);
}

describe('PreferencesApi', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads the preferences the portal keeps for the person', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            theme: 'navy',
            cast: null,
            center_style: 'atlas',
            assistant_agent: 'kitchen',
            assistant_model: null,
            auto_approve: true,
            updated_at: '2026-12-17T09:30:00Z',
          }),
        ),
      ),
    );

    expect(await api().read()).toEqual({
      theme: 'navy',
      cast: null,
      centerStyle: 'atlas',
      assistantAgent: 'kitchen',
      assistantModel: null,
      autoApprove: true,
    });
  });

  it('patches only the fields it is given, null clearing one', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', fetch);

    await api().change({ centerStyle: 'sky', assistantModel: null });

    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
    expect([url, init.method]).toEqual([PREFERENCES_URL, 'PATCH']);
    expect(JSON.parse(init.body as string)).toEqual({ center_style: 'sky', assistant_model: null });
  });
});
