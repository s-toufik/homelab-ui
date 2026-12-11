import { Injectable, inject } from '@angular/core';
import {
  GatewayApi,
  GatewayApiError,
  type GatewayRequest,
} from '@shared/infrastructure/gateway-api';
import { HomelabServer } from '@shared/infrastructure/homelab-server';
import type {
  NotificationQuery,
  NotificationStatus,
  NotificationSummary,
} from '../../domain/notification';
import NOTIFICATION_SERVICE from '../notification-service.json';

const NOTIFICATIONS = '/v1/notifications';

interface NotificationRow {
  readonly id: string;
  readonly channel: string;
  readonly target: string | null;
  readonly subject: string;
  readonly owner: string;
  readonly source: string;
  readonly correlation: Readonly<Record<string, string>>;
  readonly status: NotificationStatus;
  readonly attempts: number;
  readonly last_error: string | null;
  readonly reference: string | null;
  readonly requested_at: string;
  readonly updated_at: string;
  readonly sent_at: string | null;
}

interface NotificationListRow {
  readonly notifications: readonly NotificationRow[];
}

@Injectable({ providedIn: 'root' })
export class NotificationRepository {
  private readonly server = inject(HomelabServer);
  private readonly gateway = inject(GatewayApi);

  async list(query: NotificationQuery = {}): Promise<NotificationSummary[]> {
    const params = new URLSearchParams();
    if (query.status) params.set('status', query.status);
    if (query.limit) params.set('limit', String(query.limit));
    const search = params.toString();
    const { notifications } = await this.call<NotificationListRow>(
      `${NOTIFICATIONS}${search ? `?${search}` : ''}`,
    );
    return notifications.map(toSummary);
  }

  async retry(id: string): Promise<NotificationSummary> {
    const path = `${NOTIFICATIONS}/${encodeURIComponent(id)}/retry`;
    return toSummary(await this.call<NotificationRow>(path, { method: 'POST' }));
  }

  private async call<T>(path: string, request: GatewayRequest = {}): Promise<T> {
    try {
      return await this.gateway.json<T>(this.server.api(NOTIFICATION_SERVICE, path), request);
    } catch (error) {
      if (error instanceof GatewayApiError) throw error;
      throw new Error(
        `Can't reach notification-service at ${this.server.api(NOTIFICATION_SERVICE)}`,
      );
    }
  }
}

function toSummary(row: NotificationRow): NotificationSummary {
  return {
    id: row.id,
    channel: row.channel,
    target: row.target,
    subject: row.subject,
    owner: row.owner,
    source: row.source,
    correlation: row.correlation,
    status: row.status,
    attempts: row.attempts,
    lastError: row.last_error,
    reference: row.reference,
    requestedAt: row.requested_at,
    updatedAt: row.updated_at,
    sentAt: row.sent_at,
  };
}
