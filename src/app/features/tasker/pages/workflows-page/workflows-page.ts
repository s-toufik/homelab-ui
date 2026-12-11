import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { WorkflowsStore } from '../../application/workflows.store';
import { WorkspaceStore } from '../../application/workspace.store';
import { RunDetailView } from '../../components/run-detail/run-detail';
import { RunTable } from '../../components/run-table/run-table';
import { TaskerNav } from '../../components/tasker-nav/tasker-nav';
import { WorkflowTable } from '../../components/workflow-table/workflow-table';
import { WORKFLOW_STATES, type WorkflowSummary } from '../../domain/workflow';

@Component({
  selector: 'app-workflows-page',
  imports: [FormsModule, PageHeader, RunDetailView, RunTable, TaskerNav, WorkflowTable],
  providers: [WorkflowsStore],
  templateUrl: './workflows-page.html',
  styleUrl: './workflows-page.scss',
})
export class WorkflowsPage {
  protected readonly store = inject(WorkflowsStore);
  private readonly workspace = inject(WorkspaceStore);
  private readonly router = inject(Router);
  protected readonly states = WORKFLOW_STATES;

  constructor() {
    void this.store.load();
  }

  protected async edit(workflow: WorkflowSummary): Promise<void> {
    await this.router.navigateByUrl('/tasker');
    await this.workspace.openWorkflow(workflow.id);
  }
}
