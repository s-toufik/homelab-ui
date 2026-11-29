import { TestBed } from '@angular/core/testing';
import { GatewayApi } from '@shared/infrastructure/gateway-api';
import { API_ROUTING } from '@shared/infrastructure/homelab-server';
import { AccountApiService, toCredentials, toDevices } from './account-api.service';

describe('AccountApiService attributes', () => {
  /* Keycloak's account endpoint: a read hands back the attributes as they are when it arrives, a write replaces them. */
  function keycloak() {
    let attributes: Record<string, string[]> = { locale: ['fr'] };
    const later = <T>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 0));
    const api = {
      json: (_url: string, request: { method?: string; body?: unknown } = {}) => {
        if (request.method === 'POST') {
          attributes = (request.body as { attributes: Record<string, string[]> }).attributes;
          return later(undefined);
        }
        return later({ username: 'ana', attributes: { ...attributes } });
      },
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: API_ROUTING, useValue: 'gateway' },
        { provide: GatewayApi, useValue: api },
      ],
    });
    return { service: TestBed.inject(AccountApiService), attributes: () => attributes };
  }

  it('keeps every attribute saved in quick succession', async () => {
    const { service, attributes } = keycloak();

    await Promise.all([
      service.saveAttribute('homelabTheme', 'nord'),
      service.saveAttribute('homelabCenter', 'atlas'),
      service.saveAttribute('homelabCast', 'homelab'),
    ]);

    expect(attributes()).toEqual({
      locale: ['fr'],
      homelabTheme: ['nord'],
      homelabCenter: ['atlas'],
      homelabCast: ['homelab'],
    });
  });

  it('goes on saving after a save fails', async () => {
    const { service, attributes } = keycloak();
    const api = TestBed.inject(GatewayApi) as unknown as { json: (...args: unknown[]) => unknown };
    const json = api.json;
    api.json = () => Promise.reject(new Error('offline'));

    await expect(service.saveAttribute('homelabCenter', 'atlas')).rejects.toThrow('offline');
    api.json = json;
    await service.saveAttribute('homelabCenter', 'contour');

    expect(attributes()['homelabCenter']).toEqual(['contour']);
  });
});

describe('Keycloak account API mapping', () => {
  it('names devices and converts times to milliseconds', () => {
    const devices = toDevices([
      {
        id: 'd1',
        browser: 'Firefox/132',
        os: 'Mac OS X',
        osVersion: '15',
        device: 'Other',
        current: true,
        lastAccess: 100,
        sessions: [
          {
            id: 's1',
            ipAddress: '100.64.0.2',
            started: 50,
            lastAccess: 100,
            expires: 200,
            current: true,
            clients: [{ clientId: 'oauth2-proxy' }],
          },
        ],
      },
    ]);
    expect(devices[0].label).toBe('Firefox/132 · Mac OS X 15');
    expect(devices[0].sessions[0]).toMatchObject({
      started: 50_000,
      clients: ['oauth2-proxy'],
      current: true,
    });
  });

  it('lists each stored credential', () => {
    expect(
      toCredentials([
        {
          type: 'password',
          displayName: 'Password',
          userCredentialMetadatas: [{ credential: { createdDate: 5 } }],
        },
        { type: 'otp', userCredentialMetadatas: [] },
      ]),
    ).toEqual([{ type: 'password', label: 'Password', createdMs: 5 }]);
  });
});
