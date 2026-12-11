import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NOTIFICATION_STATUSES } from '@features/notifications/domain/notification';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { EventsStore } from '../../application/events.store';
import { MomentPipe } from '../../components/moment/moment.pipe';
import { RunDetailView } from '../../components/run-detail/run-detail';
import { RunTable } from '../../components/run-table/run-table';
import { StatusBadge } from '../../components/status-badge/status-badge';
import { TaskerNav } from '../../components/tasker-nav/tasker-nav';
import { RUN_STATUSES } from '../../domain/run';

const RUN_ID = 'run_id';

@Component({
  selector: 'app-events-page',
  imports: [FormsModule, MomentPipe, PageHeader, RunDetailView, RunTable, StatusBadge, TaskerNav],
  providers: [EventsStore],
  templateUrl: './events-page.html',
  styleUrl: './events-page.scss',
})
export class EventsPage {
  protected readonly store = inject(EventsStore);
  protected readonly runStatuses = RUN_STATUSES;
  protected readonly notificationStatuses = NOTIFICATION_STATUSES;
  protected readonly runId = RUN_ID;

  constructor() {
    void this.store.load();
  }
}
