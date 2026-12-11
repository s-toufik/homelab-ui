import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import {
  isDelivering,
  type NotificationStatus,
  type NotificationSummary,
} from '@features/notifications/domain/notification';
import { NotificationRepository } from '@features/notifications/infrastructure/api/notification.repository';
import { replaceById } from '@shared/utils/by-id';
import type { RunStatus } from '../domain/run';
import type { ListState } from './list-state';
import { RunList } from './run-list';
import { TaskerControls } from './tasker-controls';
import { RUN_REPOSITORY } from './tasker-tokens';

const PAGE_SIZE = 50;
const REFRESH_MS = 5000;

@Injectable()
export class EventsStore {
  private readonly runRepository = inject(RUN_REPOSITORY);
  private readonly notificationRepository = inject(NotificationRepository);

  readonly runs = new RunList(this.runRepository, inject(TaskerControls));
  readonly notifications = signal<readonly NotificationSummary[]>([]);
  readonly runStatus = signal<RunStatus | ''>('');
  readonly notificationStatus = signal<NotificationStatus | ''>('');
  readonly state = signal<ListState>('loading');
  readonly notificationError = signal<string | null>(null);

  readonly active = computed(
    () =>
      this.runs.active() ||
      this.notifications().some((notification) => isDelivering(notification.status)),
  );

  constructor() {
    const timer = setInterval(() => {
      if (this.active()) void this.refresh();
    }, REFRESH_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  async load(): Promise<void> {
    this.state.set('loading');
    await this.refresh();
    this.state.set(this.runs.error() && this.notificationError() ? 'error' : 'ready');
  }

  async refresh(): Promise<void> {
    await Promise.all([
      this.refreshRuns(),
      this.refreshNotifications(),
      this.runs.refreshSelected(),
    ]);
  }

  filterRuns(status: RunStatus | ''): Promise<void> {
    this.runStatus.set(status);
    return this.refreshRuns();
  }

  filterNotifications(status: NotificationStatus | ''): Promise<void> {
    this.notificationStatus.set(status);
    return this.refreshNotifications();
  }

  async retry(notification: NotificationSummary): Promise<void> {
    try {
      const retried = await this.notificationRepository.retry(notification.id);
      this.notifications.update((notifications) => replaceById(notifications, retried));
    } catch (error) {
      this.notificationError.set((error as Error).message);
    }
  }

  private refreshRuns(): Promise<void> {
    const status = this.runStatus() || undefined;
    return this.runs.show(() => this.runRepository.list({ status, limit: PAGE_SIZE }));
  }

  private async refreshNotifications(): Promise<void> {
    try {
      const status = this.notificationStatus() || undefined;
      this.notifications.set(await this.notificationRepository.list({ status, limit: PAGE_SIZE }));
      this.notificationError.set(null);
    } catch (error) {
      this.notificationError.set((error as Error).message);
    }
  }
}
