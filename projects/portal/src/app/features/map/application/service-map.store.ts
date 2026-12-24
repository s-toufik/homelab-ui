import { Injectable, computed, inject, signal } from '@angular/core';
import { layoutMap } from '../domain/map-layout';
import { connected, neighbours, type ServiceMap } from '../domain/service-map';
import { ServiceMapRepository } from '../infrastructure/service-map.repository';

const EMPTY: ServiceMap = { nodes: [], edges: [] };

@Injectable({ providedIn: 'root' })
export class ServiceMapStore {
  private readonly repo = inject(ServiceMapRepository);

  readonly map = signal<ServiceMap>(EMPTY);
  readonly state = signal<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  readonly error = signal<string | null>(null);
  readonly selected = signal<string | null>(null);
  readonly hovered = signal<string | null>(null);

  readonly layout = computed(() => layoutMap(this.map()));
  readonly focus = computed(() => this.hovered() ?? this.selected());
  readonly lit = computed(() => {
    const id = this.focus();
    return id ? connected(this.map(), id) : null;
  });
  readonly picked = computed(() => {
    const id = this.selected();
    const node = this.map().nodes.find((candidate) => candidate.id === id);
    return node ? { node, ...neighbours(this.map(), node.id) } : null;
  });

  async load(): Promise<void> {
    this.state.set('loading');
    this.error.set(null);
    try {
      this.map.set(await this.repo.read());
      this.state.set('loaded');
    } catch (error) {
      this.state.set('error');
      this.error.set(error instanceof Error ? error.message : 'Could not read the map.');
    }
  }

  pick(id: string | null): void {
    this.selected.set(this.selected() === id ? null : id);
  }
}
