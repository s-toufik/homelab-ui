import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideSignedIn } from '@shared/testing/session.testing';
import { MapPage } from './map-page';

const BODY = {
  nodes: [
    { id: 'homelab-ui', label: 'homelab-ui', kind: 'ui' },
    { id: 'tasker-service', label: 'tasker-service', kind: 'app', description: 'Runs workflows' },
    { id: 'postgres', label: 'PostgreSQL', kind: 'data' },
  ],
  edges: [
    { from: 'homelab-ui', to: 'tasker-service', label: '/api/tasker' },
    { from: 'tasker-service', to: 'postgres' },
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

describe('MapPage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('draws every service and shows the neighbours of the one picked', async () => {
    const fixture = await render(new Response(JSON.stringify(BODY)));
    const element: HTMLElement = fixture.nativeElement;
    const nodes = [...element.querySelectorAll<SVGGElement>('.map__node')];

    expect(nodes.map((node) => node.getAttribute('aria-label'))).toEqual([
      'homelab-ui, UIs',
      'tasker-service, Apps',
      'PostgreSQL, Data',
    ]);
    expect(element.querySelectorAll('.map__edge').length).toBe(2);

    nodes[1].dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();

    const detail = element.querySelector('.map__detail')!.textContent!;
    expect(detail).toContain('Runs workflows');
    expect(detail).toContain('PostgreSQL');
    expect(detail).toContain('/api/tasker');
    expect(element.querySelectorAll('.map__edge--lit').length).toBe(2);
  });

  it('says when the map cannot be read', async () => {
    const fixture = await render(new Response('', { status: 404 }));

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'The map could not be read: 404',
    );
  });
});
