export const NOTIFICATION_STATUSES = ['PENDING', 'SENDING', 'SENT', 'FAILED'] as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];

export interface NotificationSummary {
  readonly id: string;
  readonly channel: string;
  readonly target: string | null;
  readonly subject: string;
  readonly owner: string;
  readonly source: string;
  readonly correlation: Readonly<Record<string, string>>;
  readonly status: NotificationStatus;
  readonly attempts: number;
  readonly lastError: string | null;
  readonly reference: string | null;
  readonly requestedAt: string;
  readonly updatedAt: string;
  readonly sentAt: string | null;
}

export interface NotificationQuery {
  readonly status?: NotificationStatus;
  readonly limit?: number;
}

export function isDelivering(status: NotificationStatus): boolean {
  return status === 'PENDING' || status === 'SENDING';
}
