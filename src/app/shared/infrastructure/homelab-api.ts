import { Injectable, inject } from '@angular/core';
import { OidcSession } from './oidc-session';

export class HomelabApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HomelabApiError';
  }
}

export interface HomelabRequest {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  contentType?: string;
  accept?: string;
  signal?: AbortSignal;
  timeoutMs?: number | null;
}

const DEFAULT_TIMEOUT_MS = 15_000;
const HEALTH_TIMEOUT_MS = 4000;
const READINESS_PATH = '/actuator/health/readiness';

@Injectable({ providedIn: 'root' })
export class HomelabApi {
  private readonly session = inject(OidcSession);

  async json<T>(url: string, request: HomelabRequest = {}): Promise<T> {
    const response = await this.send(url, request);
    if (response.status === 204) return undefined as T;
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  async text(url: string, request: HomelabRequest = {}): Promise<string> {
    return (await this.send(url, request)).text();
  }

  async send(url: string, request: HomelabRequest = {}): Promise<Response> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${await this.session.accessToken()}`,
      Accept: request.accept ?? 'application/json',
    };
    let body: BodyInit | undefined;
    if (request.body instanceof FormData) {
      body = request.body;
    } else if (request.body !== undefined) {
      const contentType = request.contentType ?? 'application/json';
      headers['Content-Type'] = contentType;
      body =
        typeof request.body === 'string' && contentType !== 'application/json'
          ? request.body
          : JSON.stringify(request.body);
    }

    const response = await fetch(url, {
      method: request.method ?? 'GET',
      headers,
      body,
      signal: signalOf(request),
    });

    if (response.status === 401) {
      this.session.expired.set(true);
      throw new HomelabApiError(401, 'Your session has ended: sign in again.');
    }
    if (response.status === 403) {
      throw new HomelabApiError(403, "You don't have access to this.");
    }
    if (!response.ok) {
      throw new HomelabApiError(response.status, await errorMessage(response));
    }
    return response;
  }

  async isReady(basePath: string): Promise<boolean> {
    try {
      const response = await fetch(`${basePath}${READINESS_PATH}`, {
        signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}

function signalOf(request: HomelabRequest): AbortSignal | undefined {
  const timeoutMs = request.timeoutMs === undefined ? DEFAULT_TIMEOUT_MS : request.timeoutMs;
  const signals = [
    ...(timeoutMs === null ? [] : [AbortSignal.timeout(timeoutMs)]),
    ...(request.signal ? [request.signal] : []),
  ];
  return signals.length ? AbortSignal.any(signals) : undefined;
}

async function errorMessage(response: Response): Promise<string> {
  const text = await response.text().catch(() => '');
  try {
    const body = JSON.parse(text) as { message?: string; error?: string; detail?: unknown };
    const detail = body.message ?? body.error ?? detailText(body.detail);
    if (detail) return `${response.status}: ${detail}`;
  } catch {
    if (text && text.length < 300) return `${response.status}: ${text.trim()}`;
  }
  return `The server answered ${response.status}.`;
}

function detailText(detail: unknown): string | undefined {
  if (typeof detail === 'string') return detail;
  const [first] = Array.isArray(detail) ? detail : [];
  const message = (first as { msg?: unknown } | undefined)?.msg;
  return typeof message === 'string' ? message : undefined;
}
