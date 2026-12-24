import { Component, computed, inject } from '@angular/core';
import { OidcSession } from '@shared/infrastructure/oidc-session';
import { AppsStore } from '@shell/application/apps.store';
import { briefing, dateLine, displayName, greeting } from '../../domain/briefing';

@Component({
  selector: 'app-today-page',
  templateUrl: './today-page.html',
  styleUrl: './today-page.scss',
})
export class TodayPage {
  private readonly session = inject(OidcSession);
  private readonly store = inject(AppsStore);

  private readonly now = new Date();
  protected readonly date = dateLine(this.now).toUpperCase();
  protected readonly hello = computed(() =>
    greeting(this.now, displayName(this.session.user()?.username)),
  );
  protected readonly apps = this.store.links;
  protected readonly brief = computed(() => briefing(this.apps().length));

  constructor() {
    void this.store.load();
  }
}
