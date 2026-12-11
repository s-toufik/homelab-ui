import { Component, computed, input } from '@angular/core';

const TONES: Readonly<Record<string, string>> = {
  ACTIVE: 'ok',
  SUCCEEDED: 'ok',
  SENT: 'ok',
  QUEUED: 'warn',
  RUNNING: 'warn',
  PAUSED: 'warn',
  PENDING: 'warn',
  SENDING: 'warn',
  FAILED: 'bad',
};

@Component({
  selector: 'app-status-badge',
  template: `<span [class]="'hl-badge hl-badge--' + tone()">{{ label() }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<string>();

  protected readonly tone = computed(() => TONES[this.status()] ?? 'muted');
  protected readonly label = computed(() => {
    const status = this.status();
    return status.charAt(0) + status.slice(1).toLowerCase();
  });
}
