import { Component, input, output } from '@angular/core';
import { isSettled, type Run } from '../../domain/run';
import { MomentPipe } from '../moment/moment.pipe';
import { StatusBadge } from '../status-badge/status-badge';

@Component({
  selector: 'app-run-table',
  imports: [MomentPipe, StatusBadge],
  templateUrl: './run-table.html',
  styleUrl: './run-table.scss',
})
export class RunTable {
  readonly runs = input.required<readonly Run[]>();
  readonly selectedId = input<string | null>(null);
  readonly showOwner = input(false);
  readonly empty = input('No runs yet.');

  readonly opened = output<Run>();
  readonly cancelled = output<Run>();

  protected settled(run: Run): boolean {
    return isSettled(run.status);
  }

  protected cancel(event: Event, run: Run): void {
    event.stopPropagation();
    this.cancelled.emit(run);
  }
}
