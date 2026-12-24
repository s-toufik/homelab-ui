import { TestBed } from '@angular/core/testing';
import { provideSignedIn } from '@shared/testing/session.testing';
import { HOMELAB_FEATURES } from '@shell/application/homelab-features';
import { SHELL_APP } from '@shell/application/shell-app';
import { appConfig } from './app.config';
import { routes } from './app.routes';

describe('the portal', () => {
  it('registers features with unique ids, and every page and pinned page has a route', () => {
    TestBed.configureTestingModule({ providers: [...appConfig.providers, provideSignedIn()] });
    const features = TestBed.inject(HOMELAB_FEATURES);
    const ids = features.map((feature) => feature.id);
    const routed = new Set(routes.map((route) => `/${route.path}`));

    expect(new Set(ids).size).toBe(ids.length);
    for (const feature of features) expect(routed).toContain(feature.entry.path);
    for (const page of TestBed.inject(SHELL_APP).pinned) expect(routed).toContain(page.path);
  });
});
