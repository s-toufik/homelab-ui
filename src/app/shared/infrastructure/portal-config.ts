import { InjectionToken } from '@angular/core';

export interface PortalConfig {
  readonly issuer: string;
  readonly clientId: string;
}

export const PORTAL_CONFIG = new InjectionToken<PortalConfig>('PORTAL_CONFIG');

const CONFIG_PATH = '/config.json';

export async function loadPortalConfig(): Promise<PortalConfig> {
  const response = await fetch(CONFIG_PATH, { cache: 'no-store' });
  if (!response.ok) throw new Error(`The portal has no configuration: ${response.status}`);
  return parsePortalConfig(await response.json());
}

export function parsePortalConfig(body: unknown): PortalConfig {
  const { issuer, clientId } = (body ?? {}) as Partial<Record<keyof PortalConfig, unknown>>;
  if (typeof issuer !== 'string' || !issuer || typeof clientId !== 'string' || !clientId) {
    throw new Error('The portal configuration needs an issuer and a clientId');
  }
  return { issuer: issuer.replace(/\/+$/, ''), clientId };
}
