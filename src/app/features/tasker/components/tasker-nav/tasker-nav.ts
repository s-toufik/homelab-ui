import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AccessStore } from '@shell/application/access.store';

@Component({
  selector: 'app-tasker-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="hl-tabs" aria-label="Tasker">
      <a
        class="hl-tab"
        routerLink="/tasker"
        routerLinkActive="hl-tab--active"
        [routerLinkActiveOptions]="{ exact: true }"
        >Editor</a
      >
      <a class="hl-tab" routerLink="/tasker/workflows" routerLinkActive="hl-tab--active"
        >Workflows</a
      >
      <a class="hl-tab" routerLink="/tasker/events" routerLinkActive="hl-tab--active">Events</a>
      @if (access.isAdmin()) {
        <a class="hl-tab" routerLink="/tasker/admin" routerLinkActive="hl-tab--active">Admin</a>
      }
    </nav>
  `,
})
export class TaskerNav {
  protected readonly access = inject(AccessStore);
}
