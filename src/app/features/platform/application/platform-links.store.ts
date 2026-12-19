import { Injectable, computed, inject, signal } from '@angular/core';
import { AccessStore } from '@shell/application/access.store';
import { visibleGroups, type PlatformLink } from '../domain/platform-link';
import { PlatformLinkRepository } from '../infrastructure/platform-link.repository';

@Injectable({ providedIn: 'root' })
export class PlatformLinksStore {
  private readonly repo = inject(PlatformLinkRepository);
  private readonly access = inject(AccessStore);

  readonly links = signal<readonly PlatformLink[]>([]);
  readonly state = signal<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  readonly error = signal<string | null>(null);
  readonly groups = computed(() => visibleGroups(this.links(), this.access.isAdmin()));

  async load(): Promise<void> {
    this.state.set('loading');
    this.error.set(null);
    try {
      this.links.set(await this.repo.list());
      this.state.set('loaded');
    } catch (error) {
      this.state.set('error');
      this.error.set(error instanceof Error ? error.message : 'Could not read the platform links.');
    }
  }
}
