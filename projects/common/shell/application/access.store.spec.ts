import { TestBed } from '@angular/core/testing';
import { UrlTree, provideRouter, type Route, type UrlSegment } from '@angular/router';
import { OidcSession } from '@shared/infrastructure/oidc-session';
import { provideSignedIn } from '@shared/testing/session.testing';
import type { HomelabFeature } from '../domain/homelab-feature';
import { requireAccess, requireAdmin } from './access.guard';
import { AccessStore } from './access.store';
import { provideHomelabFeature } from './homelab-features';

function feature(id: string, extra: Partial<HomelabFeature> = {}): HomelabFeature {
  return {
    id,
    label: id,
    description: '',
    icon: [],
    color: '#000000',
    hue: 'slate',
    category: 'Platform',
    entry: { kind: 'page', path: `/${id}` },
    ...extra,
  };
}

function setup(roles: string[], groups: string[] = []) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideSignedIn(),
      provideHomelabFeature(() => feature('tasker', { access: 'app:tasker' })),
      provideHomelabFeature(() => feature('metrics', { access: 'page:metrics' })),
      provideHomelabFeature(() => feature('admin-board', { adminOnly: true })),
      provideHomelabFeature(() => feature('today')),
      provideHomelabFeature(() => feature('agent', { listed: false })),
    ],
  });
  const session = TestBed.inject(OidcSession);
  session.roles.set(roles);
  session.groups.set(groups);
  return TestBed.inject(AccessStore);
}

function run(guard: ReturnType<typeof requireAccess>, path = ''): unknown {
  const segments = path
    .split('/')
    .filter(Boolean)
    .map((part) => ({ path: part }) as UrlSegment);
  return TestBed.runInInjectionContext(() => guard({} as Route, segments));
}

describe('AccessStore', () => {
  it('shows a person only the pages they were given, plus the ones everyone has', () => {
    const access = setup(['app:tasker', 'agent:kitchen']);
    expect(access.features().map((f) => f.id)).toEqual(['tasker', 'today']);
    expect([access.can('agent:kitchen'), access.can('agent:travel')]).toEqual([true, false]);
  });

  it('gives an admin every page, admin-only ones included', () => {
    const access = setup([], ['homelab-admins']);
    expect(access.features().map((f) => f.id)).toEqual([
      'tasker',
      'metrics',
      'admin-board',
      'today',
    ]);
    expect(access.can('agent:travel')).toBe(true);
  });

  it('never lets a non-admin into an admin-only page, whatever roles they have', () => {
    const access = setup(['page:metrics']);
    expect(access.canUse({ adminOnly: true, access: 'page:metrics' })).toBe(false);
  });
});

describe('access guards', () => {
  it('passes a page a person was not given on to the next route, and sends a non-admin home', () => {
    setup(['agent:kitchen']);
    expect(run(requireAccess('page:metrics'))).toBe(false);
    expect(run(requireAccess('agent:kitchen'))).toBe(true);
    expect(run(requireAdmin)).toBeInstanceOf(UrlTree);
  });
});
