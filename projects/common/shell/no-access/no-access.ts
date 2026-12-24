import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { SHELL_APP } from '../application/shell-app';

@Component({
  selector: 'app-no-access',
  template: `
    <div class="hl-page hl-page--narrow no-access">
      <h1 class="hl-display">{{ app.name }} is not open to you</h1>
      <p class="hl-muted">
        An admin gives it with the role <code class="hl-mono">{{ access }}</code> in Keycloak.
      </p>
      @if (app.portalUrl; as portal) {
        <a class="hl-btn hl-btn--primary" [href]="portal">Back to Homelab</a>
      }
    </div>
  `,
  styles: `
    .no-access {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.75rem;
      padding-top: 4rem;
    }
  `,
})
export class NoAccess {
  protected readonly app = inject(SHELL_APP);
  protected readonly access = String(inject(ActivatedRoute).snapshot.data['access'] ?? '');
}
