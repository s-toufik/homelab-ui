import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { OidcSession } from '@shared/infrastructure/oidc-session';
import { ScrollLockDirective } from '@shared/ui/scroll-lock/scroll-lock.directive';

@Component({
  selector: 'app-session-expired',
  imports: [ScrollLockDirective],
  templateUrl: './session-expired.html',
  styleUrl: './session-expired.scss',
})
export class SessionExpired {
  protected readonly session = inject(OidcSession);
  private readonly action = viewChild<ElementRef<HTMLButtonElement>>('action');

  constructor() {
    effect(() => this.action()?.nativeElement.focus());
  }
}
