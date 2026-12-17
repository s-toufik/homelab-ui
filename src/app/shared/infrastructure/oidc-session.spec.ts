import { TestBed } from '@angular/core/testing';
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
    vi.spyOn(manager, 'getUser').mockResolvedValue(null);
    vi.spyOn(manager, 'signinSilent').mockRejectedValue(new Error('no refresh token'));

    await expect(current.accessToken()).rejects.toBeInstanceOf(SessionExpiredError);
    expect(current.expired()).toBe(true);
  });

  it('signs in when there is no session to restore', async () => {
    const current = session();
    const manager = TestBed.inject(OIDC_USER_MANAGER);
    vi.spyOn(manager, 'getUser').mockResolvedValue(null);
    vi.spyOn(manager, 'signinSilent').mockResolvedValue(null);
    const signIn = vi.spyOn(manager, 'signinRedirect').mockResolvedValue(undefined);

    await current.load();

    expect(signIn).toHaveBeenCalledOnce();
    expect(current.user()).toBeNull();
  });
});

describe('safeReturnPath', () => {
  it('only returns to a path of the portal', () => {
    expect(safeReturnPath('/kitchen?tab=recipes')).toBe('/kitchen?tab=recipes');
    expect(safeReturnPath('//evil.example')).toBe('/');
    expect(safeReturnPath('https://evil.example')).toBe('/');
    expect(safeReturnPath('/auth/callback?code=x')).toBe('/');
    expect(safeReturnPath(undefined)).toBe('/');
  });
});
