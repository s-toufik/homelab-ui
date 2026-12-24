import { TestBed } from '@angular/core/testing';
import type { User } from 'oidc-client-ts';
import { provideSignedIn, TEST_ISSUER, TEST_TOKEN } from '@shared/testing/session.testing';
import {
  OIDC_USER_MANAGER,
  OidcSession,
  SessionExpiredError,
  safeReturnPath,
} from './oidc-session';

function session(groups: readonly string[] = [], roles: readonly string[] = []): OidcSession {
  TestBed.configureTestingModule({ providers: provideSignedIn({ groups, roles }) });
  return TestBed.inject(OidcSession);
}

describe('OidcSession', () => {
  it('takes the user, groups and roles from the signed-in user', async () => {
    const current = session(['homelab-admins'], ['app:tasker']);

    await current.load();

    expect(current.user()).toEqual({ username: 'you', email: 'you@example.com' });
    expect(current.roles()).toEqual(['app:tasker']);
    expect(current.isAdmin()).toBe(true);
    expect(current.accountUrl).toBe(`${TEST_ISSUER}/account`);
  });

  it('is not an admin outside the admins group', async () => {
    const current = session(['homelab-users']);

    await current.load();

    expect(current.isAdmin()).toBe(false);
  });

  it('gives the access token, and ends the session when it cannot be renewed', async () => {
    const current = session();
    expect(await current.accessToken()).toBe(TEST_TOKEN);

    const manager = TestBed.inject(OIDC_USER_MANAGER);
    vi.spyOn(manager, 'getUser').mockResolvedValue(expiredUser('refresh-token'));
    vi.spyOn(manager, 'signinSilent').mockRejectedValue(new Error('refresh token revoked'));

    await expect(current.accessToken()).rejects.toBeInstanceOf(SessionExpiredError);
    expect(current.expired()).toBe(true);
  });

  it('renews an expired session with its refresh token', async () => {
    const current = session();
    const manager = TestBed.inject(OIDC_USER_MANAGER);
    vi.spyOn(manager, 'getUser').mockResolvedValue(expiredUser('refresh-token'));
    const renew = vi.spyOn(manager, 'signinSilent');
    const signIn = vi.spyOn(manager, 'signinRedirect');

    await current.load();

    expect(renew).toHaveBeenCalledOnce();
    expect(signIn).not.toHaveBeenCalled();
    expect(current.user()).toEqual({ username: 'you', email: 'you@example.com' });
  });

  it('signs in at once when there is no session to restore', async () => {
    const current = session();
    const manager = TestBed.inject(OIDC_USER_MANAGER);
    vi.spyOn(manager, 'getUser').mockResolvedValue(null);
    const renew = vi.spyOn(manager, 'signinSilent');
    const signIn = vi.spyOn(manager, 'signinRedirect').mockResolvedValue(undefined);

    await current.load();

    expect(renew).not.toHaveBeenCalled();
    expect(signIn).toHaveBeenCalledOnce();
    expect(current.user()).toBeNull();
  });

  it('signs in at once when the expired session has no refresh token', async () => {
    const current = session();
    const manager = TestBed.inject(OIDC_USER_MANAGER);
    vi.spyOn(manager, 'getUser').mockResolvedValue(expiredUser(undefined));
    const renew = vi.spyOn(manager, 'signinSilent');
    const signIn = vi.spyOn(manager, 'signinRedirect').mockResolvedValue(undefined);

    await current.load();

    expect(renew).not.toHaveBeenCalled();
    expect(signIn).toHaveBeenCalledOnce();
  });
});

function expiredUser(refreshToken: string | undefined): User {
  return { expired: true, refresh_token: refreshToken, profile: {} } as unknown as User;
}

describe('safeReturnPath', () => {
  it('only returns to a path of the app it signed in for', () => {
    expect(safeReturnPath('/platform?group=Data', '/')).toBe('/platform?group=Data');
    expect(safeReturnPath('/kitchen/recipes', '/kitchen/')).toBe('/kitchen/recipes');
    expect(safeReturnPath('/platform', '/kitchen/')).toBe('/kitchen/');
    expect(safeReturnPath('//evil.example', '/')).toBe('/');
    expect(safeReturnPath('https://evil.example', '/')).toBe('/');
    expect(safeReturnPath('/auth/callback?code=x', '/')).toBe('/');
    expect(safeReturnPath('/tasker/auth/callback?code=x', '/tasker/')).toBe('/tasker/');
    expect(safeReturnPath(undefined, '/tasker/')).toBe('/tasker/');
  });
});
