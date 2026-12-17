import type { Provider } from '@angular/core';
import { OIDC_USER_MANAGER } from '@shared/infrastructure/oidc-session';
import { PORTAL_CONFIG } from '@shared/infrastructure/portal-config';

export const TEST_TOKEN = 'test-access-token';
export const TEST_ISSUER = 'https://keycloak.example.test/realms/homelab';

export interface TestIdentity {
  readonly username?: string;
  readonly groups?: readonly string[];
  readonly roles?: readonly string[];
}

export function provideSignedIn(identity: TestIdentity = {}): Provider[] {
  const user = {
    access_token: TEST_TOKEN,
    expired: false,
    profile: {
      sub: 'subject',
      preferred_username: identity.username ?? 'you',
      email: 'you@example.com',
      groups: identity.groups ?? [],
      roles: identity.roles ?? [],
    },
  };
  return [
    { provide: PORTAL_CONFIG, useValue: { issuer: TEST_ISSUER, clientId: 'portal' } },
    {
      provide: OIDC_USER_MANAGER,
      useValue: {
        events: { addUserLoaded: () => undefined, addSilentRenewError: () => undefined },
        getUser: () => Promise.resolve(user),
        signinSilent: () => Promise.resolve(user),
        signinRedirect: () => Promise.resolve(),
        signinRedirectCallback: () => Promise.resolve(user),
        signoutRedirect: () => Promise.resolve(),
      },
    },
  ];
}
