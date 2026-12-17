import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideAgentFeature } from '@features/agent/agent.feature';
import { OidcSession } from '@shared/infrastructure/oidc-session';
import { provideSignedIn } from '@shared/testing/session.testing';
import { routes } from './app.routes';
import { App } from './app';

describe('App', () => {
  afterEach(() => vi.unstubAllGlobals());

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideAgentFeature(), provideSignedIn()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('opens on the Center sky, with the Today briefing at /today', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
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

  it('offers the assistant on other pages', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]')));
    TestBed.inject(OidcSession).roles.set(['app:issues']);
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    await router.navigateByUrl('/issues');
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-assistant-drawer')).toBeTruthy();
    expect(
      compiled.querySelector('[aria-label="Open the assistant beside this page"]'),
    ).toBeTruthy();
  });
});
