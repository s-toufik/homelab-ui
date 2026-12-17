import { Injectable, inject } from '@angular/core';
import { HomelabApi, HomelabApiError } from '@shared/infrastructure/homelab-api';
import { SessionExpiredError } from '@shared/infrastructure/oidc-session';
import { KITCHEN_PATH } from '../kitchen-path';

const TIMEOUT_MS = 6000;

export class StaleVersionError extends Error {}
export class NotFoundError extends Error {}

@Injectable({ providedIn: 'root' })
export class KitchenApiClient {
  private readonly api = inject(HomelabApi);

  async get<T>(path: string): Promise<T> {
    return this.request<T>(path, 'GET');
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>(path, 'POST', body);
  }

  async delete<T>(path: string): Promise<T> {
    return this.request<T>(path, 'DELETE');
  }

  private async request<T>(
    path: string,
    method: 'GET' | 'POST' | 'DELETE',
    body?: unknown,
  ): Promise<T> {
    try {
      return await this.api.json<T>(`${KITCHEN_PATH}${path}`, {
        method,
        body,
        timeoutMs: TIMEOUT_MS,
      });
    } catch (error) {
      if (error instanceof HomelabApiError) throw kitchenError(error);
      if (error instanceof SessionExpiredError) throw error;
      throw new Error(`Can't reach the kitchen service at ${KITCHEN_PATH}`, { cause: error });
    }
  }
}

function kitchenError(error: HomelabApiError): Error {
  if (error.status === 404) return new NotFoundError(error.message);
  if (error.status === 409) return new StaleVersionError(error.message);
  return error;
}
