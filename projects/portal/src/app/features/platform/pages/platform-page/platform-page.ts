import { Component, computed, inject, signal } from '@angular/core';
import { HUES, type Hue } from '@shell/domain/homelab-feature';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { PlatformLinksStore } from '../../application/platform-links.store';
import { addressOf, matching, opensHere, type PlatformLink } from '../../domain/platform-link';

@Component({
  selector: 'app-platform-page',
  imports: [PageHeader],
  templateUrl: './platform-page.html',
  styleUrl: './platform-page.scss',
})
export class PlatformPage {
  protected readonly store = inject(PlatformLinksStore);
  protected readonly address = addressOf;
  protected readonly query = signal('');
  protected readonly group = signal<string | null>(null);

  protected readonly names = computed(() => this.store.groups().map(({ group }) => group));
  protected readonly shown = computed(() => {
    const picked = this.group();
    const groups = this.store.groups().filter(({ group }) => picked === null || group === picked);
    return matching(groups, this.query());
  });
  protected readonly count = computed(() =>
    this.shown().reduce((sum, { links }) => sum + links.length, 0),
  );

  constructor() {
    void this.store.load();
  }

  protected hue(group: string): Hue {
    return HUES[Math.max(0, this.names().indexOf(group)) % HUES.length];
  }

  protected newTab(link: PlatformLink): boolean {
    return !opensHere(link, globalThis.location.origin);
  }

  protected initials(link: PlatformLink): string {
    const words = link.label.split(/\s+/).filter(Boolean);
    return (words.length > 1 ? words[0][0] + words[1][0] : link.label.slice(0, 2)).toUpperCase();
  }

  protected search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
}
