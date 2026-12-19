import { Component, inject } from '@angular/core';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { PlatformLinksStore } from '../../application/platform-links.store';
import { addressOf } from '../../domain/platform-link';

@Component({
  selector: 'app-platform-page',
  imports: [PageHeader],
  templateUrl: './platform-page.html',
  styleUrl: './platform-page.scss',
})
export class PlatformPage {
  protected readonly store = inject(PlatformLinksStore);
  protected readonly address = addressOf;

  constructor() {
    void this.store.load();
  }
}
