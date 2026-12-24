import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { UserManager, type User } from 'oidc-client-ts';
import { PORTAL_CONFIG } from './portal-config';

export interface SignedInUser {
  readonly username: string;
  readonly email: string | null;
}

export class SessionExpiredError extends Error {
  constructor() {
    super('Your session has ended: sign in again.');
    this.name = 'SessionExpiredError';
  }
}

export const ADMIN_GROUP = 'homelab-admins';
export const CALLBACK = 'auth/callback';

export function appBase(): string {
  const path = new URL(globalThis.document?.baseURI ?? '/', 'http://local').pathname;
  return path.endsWith('/') ? path : `${path}/`;
}

export const OIDC_USER_MANAGER = new InjectionToken<UserManager>('OIDC_USER_MANAGER', {
  factory: () => {
    const config = inject(PORTAL_CONFIG);
    const home = `${globalThis.location.origin}${appBase()}`;
    return new UserManager({
      authority: config.issuer,
      client_id: config.clientId,
      redirect_uri: `${home}${CALLBACK}`,
      post_logout_redirect_uri: home,
      scope: 'openid',
      automaticSilentRenew: true,
    });
  },
});

@Injectable({ providedIn: 'root' })
export class OidcSession {
  private readonly manager = inject(OIDC_USER_MANAGER);
  private renewal: Promise<User | null> | null = null;

  readonly accountUrl = `${inject(PORTAL_CONFIG).issuer}/account`;
  readonly user = signal<SignedInUser | null>(null);
  readonly groups = signal<readonly string[]>([]);
  readonly roles = signal<readonly string[]>([]);
  readonly isAdmin = computed(() => this.groups().includes(ADMIN_GROUP));
  readonly expired = signal(false);

  constructor() {
    this.manager.events.addUserLoaded((user) => this.adopt(user));
    this.manager.events.addSilentRenewError(() => this.expired.set(true));
  }

  async load(): Promise<void> {
    if (globalThis.location.pathname === `${appBase()}${CALLBACK}`) {
      await this.completeSignIn();
      return;
    }
    const current = await this.currentUser();
    if (current) this.adopt(current);
    else await this.signIn();
  }

  async accessToken(): Promise<string> {
    const current = await this.currentUser();
    if (current) return current.access_token;
    this.expired.set(true);
    throw new SessionExpiredError();
  }

  async signIn(): Promise<void> {
    await this.manager.signinRedirect({ url_state: returnPath() });
  }

  async signOut(): Promise<void> {
    await this.manager.signoutRedirect();
  }

  private async completeSignIn(): Promise<void> {
    try {
      const user = await this.manager.signinRedirectCallback();
      globalThis.history.replaceState(null, '', safeReturnPath(user.url_state, appBase()));
      this.adopt(user);
    } catch {
      globalThis.history.replaceState(null, '', appBase());
      this.expired.set(true);
    }
  }

  private async currentUser(): Promise<User | null> {
    const user = await this.manager.getUser();
    if (user && !user.expired) return user;
    return user?.refresh_token ? this.renew() : null;
  }

  private renew(): Promise<User | null> {
    this.renewal ??= this.manager
      .signinSilent()
      .catch(() => null)
      .finally(() => (this.renewal = null));
    return this.renewal;
  }

  private adopt(user: User): void {
    const profile = user.profile as Record<string, unknown>;
    this.user.set({
      username: String(profile['preferred_username'] ?? profile['sub'] ?? ''),
      email: typeof profile['email'] === 'string' ? profile['email'] : null,
    });
    this.groups.set(strings(profile['groups']));
    this.roles.set(strings(profile['roles']));
    this.expired.set(false);
  }
}

function strings(value: unknown): readonly string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function returnPath(): string {
  const { pathname, search, hash } = globalThis.location;
  return `${pathname}${search}${hash}`;
}

export function safeReturnPath(value: string | undefined, base: string): string {
  if (
    !value ||
    !value.startsWith(base) ||
    value.startsWith('//') ||
    value.startsWith(`${base}${CALLBACK}`)
  ) {
    return base;
  }
  return value;
}
