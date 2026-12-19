import { TestBed } from '@angular/core/testing';
import { PLATFORM_LINKS_PATH, PlatformLinkRepository } from './platform-link.repository';

describe('PlatformLinkRepository', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads the links the portal serves, never from the cache', async () => {
    const body = [
      { label: 'Grafana', url: 'https://grafana.example.ts.net', group: 'Observability' },
    ];
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(body)));
    vi.stubGlobal('fetch', fetch);

    const links = await TestBed.inject(PlatformLinkRepository).list();

    expect(fetch).toHaveBeenCalledWith(PLATFORM_LINKS_PATH, { cache: 'no-store' });
    expect(links.map(({ label }) => label)).toEqual(['Grafana']);
  });

  it('says when the links cannot be read', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })));

    await expect(TestBed.inject(PlatformLinkRepository).list()).rejects.toThrow(
      'The platform links could not be read: 404',
    );
  });
});
