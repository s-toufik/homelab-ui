import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, type Route } from '@angular/router';
import { OidcSession } from '@shared/infrastructure/oidc-session';
import { provideSignedIn } from '@shared/testing/session.testing';
import { provideShellApp } from '@shell/application/shell-app';
import { ShellRoot } from '@shell/root/shell-root';
import { KITCHEN } from './kitchen-app';
import { KITCHEN_ACCESS, routes } from './app.routes';

@Component({ selector: 'app-page-stub', template: 'page' })
class PageStub {}

function stubbed(list: readonly Route[]): Route[] {
  return list.map((route) => ({
    ...route,
    ...(route.loadComponent && route.path !== '**' && route.path !== 'appearance'
      ? { loadComponent: undefined, component: PageStub }
      : {}),
    ...(route.children ? { children: stubbed(route.children) } : {}),
  }));
}

async function open(path: string, roles: readonly string[]) {
  TestBed.configureTestingModule({
    imports: [ShellRoot],
    providers: [provideRouter(stubbed(routes)), provideShellApp(KITCHEN), provideSignedIn()],
  });
  TestBed.inject(OidcSession).roles.set(roles);
  const fixture = TestBed.createComponent(ShellRoot);
  fixture.detectChanges();
  await TestBed.inject(Router).navigateByUrl(path);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('the Kitchen app', () => {
  it('routes every pinned page behind its role', () => {
    const guarded = routes.find((route) => route.path === '' && route.children)!;
    const paths = new Set(guarded.children!.map((route) => `/${route.path}`.replace(/\/$/, '/')));
    for (const page of KITCHEN.pinned) expect(paths).toContain(page.path);
  });

  it('opens its pages to a person with its role, with the way back to Homelab', async () => {
    const element = await open('/', [KITCHEN_ACCESS]);

    expect(element.querySelector('app-page-stub')).toBeTruthy();
    expect(element.querySelector('app-sidebar')!.textContent).toContain('Kitchen');
    expect(
      element.querySelector<HTMLAnchorElement>('a[title="Homelab"]')!.getAttribute('href'),
    ).toBe('/');
  });

  it('tells a person without its role which role opens it', async () => {
    const element = await open('/', []);

    expect(element.querySelector('app-page-stub')).toBeNull();
    expect(element.querySelector('app-no-access')!.textContent).toContain(KITCHEN_ACCESS);
  });
});
