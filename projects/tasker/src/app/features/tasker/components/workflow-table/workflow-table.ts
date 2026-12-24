import { Component, input, output } from '@angular/core';
import type { WorkflowSummary } from '../../domain/workflow';
import { MomentPipe } from '../moment/moment.pipe';
import { StatusBadge } from '../status-badge/status-badge';

@Component({
  selector: 'app-workflow-table',
  imports: [MomentPipe, StatusBadge],
  templateUrl: './workflow-table.html',
  styleUrl: './workflow-table.scss',
})
export class WorkflowTable {
  readonly workflows = input.required<readonly WorkflowSummary[]>();
  readonly selectedId = input<string | null>(null);
  readonly showOwner = input(false);
  readonly revisable = input(true);
  readonly empty = input('No workflow yet.');

  readonly opened = output<WorkflowSummary>();
  readonly edit = output<WorkflowSummary>();
  readonly runNow = output<WorkflowSummary>();
  readonly pauseWorkflow = output<WorkflowSummary>();
  readonly resumeWorkflow = output<WorkflowSummary>();
  readonly archive = output<WorkflowSummary>();
  readonly remove = output<WorkflowSummary>();

  protected act(
    event: Event,
    action: { emit(workflow: WorkflowSummary): void },
    workflow: WorkflowSummary,
  ): void {
    event.stopPropagation();
    action.emit(workflow);
  }
}
