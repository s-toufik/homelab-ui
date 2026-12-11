import { Injectable, inject } from '@angular/core';
import {
  GatewayApi,
  GatewayApiError,
  type GatewayRequest,
} from '@shared/infrastructure/gateway-api';
import { HomelabServer } from '@shared/infrastructure/homelab-server';
import TASKER_SERVICE from '../tasker-service.json';

const VERSION = '/v1';

export type QueryValue = string | number | null | undefined;

@Injectable({ providedIn: 'root' })
export class TaskerApi {
  private readonly server = inject(HomelabServer);
  private readonly gateway = inject(GatewayApi);

  get<T>(path: string, query: Readonly<Record<string, QueryValue>> = {}): Promise<T> {
    return this.call<T>(`${path}${queryString(query)}`);
  }

  put<T>(path: string, body: unknown): Promise<T> {
    return this.call<T>(path, { method: 'PUT', body });
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.call<T>(path, { method: 'POST', body });
  }

  async delete(path: string): Promise<void> {
    await this.call<void>(path, { method: 'DELETE' });
  }

  private async call<T>(path: string, request: GatewayRequest = {}): Promise<T> {
    try {
      return await this.gateway.json<T>(
        this.server.api(TASKER_SERVICE, `${VERSION}${path}`),
        request,
      );
    } catch (error) {
      if (error instanceof GatewayApiError) throw error;
      throw new Error(`Can't reach tasker-service at ${this.server.api(TASKER_SERVICE)}`);
    }
  }
}

function queryString(query: Readonly<Record<string, QueryValue>>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== null && value !== undefined && value !== '') params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}
