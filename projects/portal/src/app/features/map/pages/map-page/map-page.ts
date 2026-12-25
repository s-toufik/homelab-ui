import { Component, HostListener, inject } from '@angular/core';
import { PageHeader } from '@shared/ui/page-header/page-header';
import type { Hue } from '@shell/domain/homelab-feature';
import { ServiceMapStore } from '../../application/service-map.store';
import {
  EDGE_KINDS,
  EDGE_KIND_LABELS,
  KIND_LABELS,
  type EdgeKind,
  type MapEdge,
  type Neighbour,
  type NodeKind,
} from '../../domain/service-map';

const KIND_HUES: Readonly<Record<NodeKind, Hue>> = {
  ui: 'indigo',
  app: 'blue',
  agent: 'purple',
  tool: 'teal',
  data: 'amber',
  platform: 'slate',
  outside: 'rose',
  observability: 'green',
};

@Component({
  selector: 'app-map-page',
  imports: [PageHeader],
  templateUrl: './map-page.html',
  styleUrl: './map-page.scss',
})
export class MapPage {
  protected readonly store = inject(ServiceMapStore);
  protected readonly kinds = KIND_LABELS;
  protected readonly edgeKinds = EDGE_KINDS;
  protected readonly edgeLabels = EDGE_KIND_LABELS;

  constructor() {
    void this.store.load();
  }

  protected hue(kind: NodeKind): Hue {
    return KIND_HUES[kind];
  }

  protected via(neighbour: Neighbour): string {
    const kind = neighbour.kind === 'call' ? '' : EDGE_KIND_LABELS[neighbour.kind];
    return [kind, neighbour.label].filter(Boolean).join(' · ');
  }

  protected labels(kinds: readonly EdgeKind[]): string {
    return kinds.map((kind) => EDGE_KIND_LABELS[kind]).join(', ');
  }

  protected isGroup(id: string): boolean {
    return this.store.layout().groups.some((group) => group.node.id === id);
  }

  protected shown(kind: EdgeKind): boolean {
    return this.store.shown().has(kind);
  }

  protected dim(id: string): boolean {
    const lit = this.store.lit();
    return lit !== null && !lit.has(id);
  }

  protected edgeLit(edge: MapEdge): boolean {
    const focus = this.store.focus();
    return focus !== null && (edge.from === focus || edge.to === focus);
  }

  protected edgeDim(edge: MapEdge): boolean {
    if (this.store.focus() !== null) return !this.edgeLit(edge);
    const found = this.store.found();
    return found !== null && !(found.has(edge.from) && found.has(edge.to));
  }

  protected onNodeKey(event: KeyboardEvent, id: string): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.store.pick(id);
  }

  protected onSearch(event: Event): void {
    this.store.search((event.target as HTMLInputElement).value);
  }

  protected onSearchKey(event: KeyboardEvent): void {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    this.store.pickFirstFound();
  }

  @HostListener('keydown.escape')
  protected onEscape(): void {
    this.store.selected.set(null);
  }
}
