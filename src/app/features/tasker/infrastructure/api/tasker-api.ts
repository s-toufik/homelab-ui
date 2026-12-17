import { Injectable, inject } from '@angular/core';
import {
  HomelabApi,
  HomelabApiError,
  type HomelabRequest,
} from '@shared/infrastructure/homelab-api';
import { SessionExpiredError } from '@shared/infrastructure/oidc-session';
import { TASKER_PATH } from '../tasker-path';

const VERSION = '/v1';

export type QueryValue = string | number | null | undefined;

@Injectable({ providedIn: 'root' })
export class TaskerApi {
  private readonly api = inject(HomelabApi);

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

  private async call<T>(path: string, request: HomelabRequest = {}): Promise<T> {
    try {
      return await this.api.json<T>(`${TASKER_PATH}${VERSION}${path}`, request);
    } catch (error) {
      if (error instanceof HomelabApiError || error instanceof SessionExpiredError) throw error;
      throw new Error(`Can't reach tasker-service at ${TASKER_PATH}`, { cause: error });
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
