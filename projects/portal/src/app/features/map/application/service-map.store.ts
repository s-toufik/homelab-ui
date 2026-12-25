import { Injectable, computed, inject, signal } from '@angular/core';
import { layoutMap } from '../domain/map-layout';
import {
  SHOWN_AT_FIRST,
  connected,
  hiddenKinds,
  matching,
  members,
  neighbours,
  shownEdges,
  type EdgeKind,
  type ServiceMap,
} from '../domain/service-map';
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
  readonly shown = signal<ReadonlySet<EdgeKind>>(SHOWN_AT_FIRST);
  readonly query = signal('');

  readonly layout = computed(() => layoutMap(this.map()));
  readonly edges = computed(() => shownEdges(this.map(), this.shown()));
  readonly drawn = computed(() => {
    const shown = this.shown();
    return this.layout().edges.filter((placed) => shown.has(placed.edge.kind));
  });
  readonly focus = computed(() => this.hovered() ?? this.selected());
  readonly found = computed(() => matching(this.map(), this.query()));
  readonly lit = computed(() => {
    const id = this.focus();
    return id ? connected(this.map(), id, this.edges()) : this.found();
  });
  readonly picked = computed(() => {
    const id = this.selected();
    const map = this.map();
    const node = map.nodes.find((candidate) => candidate.id === id);
    if (!node) return null;
    return {
      node,
      group: map.nodes.find((candidate) => candidate.id === node.group) ?? null,
      members: members(map, node.id),
      hidden: hiddenKinds(map, node.id, this.shown()),
      ...neighbours(map, node.id, this.edges()),
    };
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

  toggle(kind: EdgeKind): void {
    const next = new Set(this.shown());
    if (next.has(kind)) next.delete(kind);
    else next.add(kind);
    this.shown.set(next);
  }

  search(text: string): void {
    this.query.set(text);
  }

  pickFirstFound(): void {
    const found = this.found();
    const first = this.map().nodes.find((node) => found?.has(node.id));
    if (first) this.selected.set(first.id);
  }
}
