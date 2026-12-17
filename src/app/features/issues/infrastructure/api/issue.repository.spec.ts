import { TestBed } from '@angular/core/testing';
import { provideSignedIn } from '@shared/testing/session.testing';
import { ISSUES_URL, IssueRepository } from './issue.repository';

function repository(): IssueRepository {
  TestBed.configureTestingModule({ providers: provideSignedIn() });
  return TestBed.inject(IssueRepository);
}

describe('IssueRepository', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends a report as a form with its screenshot', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 201 }));
    vi.stubGlobal('fetch', fetch);
    const screenshot = new Blob(['jpeg'], { type: 'image/jpeg' });

    await repository().create({
      title: 'Overlap',
      description: 'Buttons overlap',
      pagePath: '/kitchen',
      userAgent: 'test',
      screenshot,
    });

    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
    const form = init.body as FormData;
    expect([url, init.method]).toEqual([ISSUES_URL, 'POST']);
    expect((init.headers as Record<string, string>)['Content-Type']).toBeUndefined();
    expect([form.get('title'), form.get('page_path')]).toEqual(['Overlap', '/kitchen']);
    expect((form.get('screenshot') as File).name).toBe('screenshot.jpg');
  });

  it('lists the reports, reads a screenshot and changes a status', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            issues: [
              {
                id: 'i1',
                reporter: 'you',
                title: 'Overlap',
                description: 'Buttons overlap',
                page_path: '/kitchen',
                user_agent: 'test',
                has_screenshot: true,
                status: 'open',
                created_at: '2026-12-17T09:30:00Z',
              },
            ],
          }),
        ),
      )
      .mockResolvedValueOnce(new Response('png', { headers: { 'Content-Type': 'image/png' } }))
      .mockResolvedValueOnce(new Response('{}'));
    vi.stubGlobal('fetch', fetch);
    const issues = repository();

    const [report] = await issues.list();
    const picture = await issues.screenshot('i1');
    await issues.updateStatus('i1', 'fixed');

    expect(report).toMatchObject({ id: 'i1', hasScreenshot: true, pagePath: '/kitchen' });
    expect(await picture.text()).toBe('png');
    const [url, init] = fetch.mock.calls[2] as [string, RequestInit];
    expect([url, init.method, init.body]).toEqual([
      `${ISSUES_URL}/i1`,
      'PATCH',
      '{"status":"fixed"}',
    ]);
  });
});
