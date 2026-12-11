import { Component, inject } from '@angular/core';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { TaskerAdminStore } from '../../application/tasker-admin.store';
import { MomentPipe } from '../../components/moment/moment.pipe';
import { RunDetailView } from '../../components/run-detail/run-detail';
import { RunTable } from '../../components/run-table/run-table';
import { TaskerNav } from '../../components/tasker-nav/tasker-nav';
import { WorkflowTable } from '../../components/workflow-table/workflow-table';

@Component({
  selector: 'app-tasker-admin-page',
  imports: [MomentPipe, PageHeader, RunDetailView, RunTable, TaskerNav, WorkflowTable],
  providers: [TaskerAdminStore],
  templateUrl: './admin-page.html',
  styleUrl: './admin-page.scss',
})
export class TaskerAdminPage {
  protected readonly store = inject(TaskerAdminStore);

  constructor() {
    void this.store.load();
  }
}
