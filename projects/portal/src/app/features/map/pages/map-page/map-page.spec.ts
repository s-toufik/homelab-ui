import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideSignedIn } from '@shared/testing/session.testing';
import { MapPage } from './map-page';

const BODY = {
  nodes: [
    { id: 'homelab-ui', label: 'homelab-ui', kind: 'ui' },
    {
      id: 'tasker-service',
      label: 'tasker-service',
      kind: 'app',
      description: 'Runs workflows',
      namespace: 'apps',
    },
    { id: 'postgres', label: 'PostgreSQL', kind: 'data' },
    { id: 'postgres/tasker-service', label: 'tasker-service', kind: 'data', group: 'postgres' },
    { id: 'keycloak', label: 'Keycloak', kind: 'platform' },
  ],
  edges: [
    { from: 'homelab-ui', to: 'tasker-service', label: '/api/tasker' },
    { from: 'tasker-service', to: 'postgres/tasker-service', label: 'its database', kind: 'data' },
    { from: 'tasker-service', to: 'keycloak', label: 'service token', kind: 'sign-in' },
  ],
};

async function render(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideSignedIn()] });
  const fixture = TestBed.createComponent(MapPage);
  fixture.detectChanges();
  await vi.waitFor(() => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.map__node, [role="alert"]')).not.toBeNull();
  });
  return fixture;
}

const nodes = (element: HTMLElement) => [...element.querySelectorAll<SVGGElement>('.map__node')];
const toggle = (element: HTMLElement, label: string) =>
  [...element.querySelectorAll<HTMLButtonElement>('.map__kind-toggle')].find(
    (button) => button.textContent!.trim() === label,
  )!;

describe('MapPage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('draws every service, frames the groups and shows calls and data at first', async () => {
    const fixture = await render(new Response(JSON.stringify(BODY)));
    const element: HTMLElement = fixture.nativeElement;

    expect(nodes(element).map((node) => node.getAttribute('aria-label'))).toEqual([
      'homelab-ui, UIs',
      'tasker-service, Apps',
      'PostgreSQL, Data',
      'tasker-service, Data',
      'Keycloak, Platform',
    ]);
    expect(element.querySelectorAll('.map__group').length).toBe(1);
    expect(element.querySelectorAll('.map__edge').length).toBe(2);
    expect(toggle(element, 'Sign-in').getAttribute('aria-pressed')).toBe('false');
  });

  it('shows the picked service with its namespace, its lit arrows and their labels', async () => {
    const fixture = await render(new Response(JSON.stringify(BODY)));
    const element: HTMLElement = fixture.nativeElement;

    nodes(element)[1].dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();

    const detail = element.querySelector('.map__detail')!.textContent!;
    expect(detail).toContain('namespace apps');
    expect(detail).toContain('Runs workflows');
    expect(detail).toContain('Data · its database');
    expect(detail).toContain('/api/tasker');
    expect(detail).toContain('hidden kinds: Sign-in.');
    expect(element.querySelectorAll('.map__edge--lit').length).toBe(2);
    expect(
      [...element.querySelectorAll('.map__edge-label')].map((label) => label.textContent!.trim()),
    ).toEqual(['/api/tasker', 'its database']);
  });

  it('shows a hidden kind of arrow when its button is pressed', async () => {
    const fixture = await render(new Response(JSON.stringify(BODY)));
    const element: HTMLElement = fixture.nativeElement;

    toggle(element, 'Sign-in').click();
    fixture.detectChanges();

    expect(toggle(element, 'Sign-in').getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelectorAll('.map__edge').length).toBe(3);
    expect(element.querySelectorAll('.map__edge--sign-in').length).toBe(1);
  });

  it('dims what a search does not find, and picks the first match on Enter', async () => {
    const fixture = await render(new Response(JSON.stringify(BODY)));
    const element: HTMLElement = fixture.nativeElement;
    const search = element.querySelector<HTMLInputElement>('.map__search')!;

    search.value = 'keycloak';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(element.querySelectorAll('.map__node--dim').length).toBe(4);

    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();

    expect(element.querySelector('.map__detail .map__title')!.textContent).toContain('Keycloak');
  });

  it('says when the map cannot be read', async () => {
    const fixture = await render(new Response('', { status: 404 }));

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'The map could not be read: 404',
    );
  });
});
