import { Component, input, output } from '@angular/core';
import { stepDepth, type RunDetail } from '../../domain/run';
import { MomentPipe } from '../moment/moment.pipe';
import { OutputPipe } from '../output/output.pipe';
import { StatusBadge } from '../status-badge/status-badge';

@Component({
  selector: 'app-run-detail',
  imports: [MomentPipe, OutputPipe, StatusBadge],
  templateUrl: './run-detail.html',
  styleUrl: './run-detail.scss',
})
export class RunDetailView {
  readonly run = input.required<RunDetail>();
  readonly closed = output<void>();

  protected readonly depth = stepDepth;
}
