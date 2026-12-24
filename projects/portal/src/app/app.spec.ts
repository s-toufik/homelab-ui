import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideSignedIn } from '@shared/testing/session.testing';
import { provideShellApp } from '@shell/application/shell-app';
import { ShellRoot } from '@shell/root/shell-root';
import { providePlatformFeature } from './features/platform/platform.feature';
import { PORTAL } from './portal-app';
import { routes } from './app.routes';

const LINKS = [
  { label: 'Chat', url: 'https://chat.example.com/', group: 'Apps' },
  { label: 'Grafana', url: 'https://grafana.example.com/', group: 'Observability' },
];

describe('the portal shell', () => {
  beforeEach(async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async () => new Response(JSON.stringify(LINKS))),
    );
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await TestBed.configureTestingModule({
      imports: [ShellRoot],
      providers: [
        provideRouter(routes),
        provideShellApp(PORTAL),
        providePlatformFeature(),
        provideSignedIn(),
      ],
    }).compileComponents();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('opens on the Center sky, with Today one click away', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(ShellRoot);
    fixture.detectChanges();

    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-sidebar')).toBeTruthy();
    expect(compiled.querySelector('app-center-page')).toBeTruthy();

    await router.navigateByUrl('/today');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(compiled.querySelector('app-today-page')).toBeTruthy();
  });

  it('lists the apps in the sidebar, another site opening in a new tab', async () => {
    const fixture = TestBed.createComponent(ShellRoot);
    fixture.detectChanges();
    const sidebar = fixture.nativeElement.querySelector('app-sidebar') as HTMLElement;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(sidebar.textContent).toContain('Chat');
    });

    const link = (label: string) =>
      [...sidebar.querySelectorAll<HTMLAnchorElement>('a.side__item')].find(
        (anchor) => anchor.textContent?.trim() === label,
      );
    expect(sidebar.textContent).toContain('Apps');
    expect(link('Chat')?.getAttribute('target')).toBe('_blank');
    expect(link('Grafana')).toBeUndefined();
    expect(link('Homelab')).toBeUndefined();
  });
});
