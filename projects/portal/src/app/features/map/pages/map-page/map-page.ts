import { Component, HostListener, inject } from '@angular/core';
import { PageHeader } from '@shared/ui/page-header/page-header';
import type { Hue } from '@shell/domain/homelab-feature';
import { ServiceMapStore } from '../../application/service-map.store';
import { NODE_HEIGHT, NODE_WIDTH } from '../../domain/map-layout';
import { KIND_LABELS, type MapEdge, type NodeKind } from '../../domain/service-map';

const KIND_HUES: Readonly<Record<NodeKind, Hue>> = {
  ui: 'indigo',
  app: 'blue',
  agent: 'purple',
  tool: 'teal',
  data: 'amber',
  platform: 'slate',
};

@Component({
  selector: 'app-map-page',
  imports: [PageHeader],
  templateUrl: './map-page.html',
  styleUrl: './map-page.scss',
})
export class MapPage {
  protected readonly store = inject(ServiceMapStore);
  protected readonly width = NODE_WIDTH;
  protected readonly height = NODE_HEIGHT;
  protected readonly kinds = KIND_LABELS;

  constructor() {
    void this.store.load();
  }

  protected hue(kind: NodeKind): Hue {
    return KIND_HUES[kind];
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
    return this.store.focus() !== null && !this.edgeLit(edge);
  }

  protected onNodeKey(event: KeyboardEvent, id: string): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.store.pick(id);
  }

  @HostListener('keydown.escape')
  protected onEscape(): void {
    this.store.selected.set(null);
  }
}
