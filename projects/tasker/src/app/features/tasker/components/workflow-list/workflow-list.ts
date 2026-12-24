import { Component, inject } from '@angular/core';
import { WorkspaceStore } from '../../application/workspace.store';
import { MomentPipe } from '../moment/moment.pipe';
import { WORKFLOW_DRAG_TYPE } from '../pane-group/pane-group';
import { StatusBadge } from '../status-badge/status-badge';

@Component({
  selector: 'app-workflow-list',
  imports: [MomentPipe, StatusBadge],
  templateUrl: './workflow-list.html',
  styleUrl: './workflow-list.scss',
})
export class WorkflowList {
  protected readonly workspace = inject(WorkspaceStore);

  protected isOpen(id: string): boolean {
    return this.workspace.documents().has(id);
  }

  protected onDragStart(event: DragEvent, id: string): void {
    event.dataTransfer?.setData(WORKFLOW_DRAG_TYPE, id);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copyMove';
    setTimeout(() => this.workspace.dragging.set(true));
  }

  protected onDragEnd(): void {
    this.workspace.dragging.set(false);
  }
}
