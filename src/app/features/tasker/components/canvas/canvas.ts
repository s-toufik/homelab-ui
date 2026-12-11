import {
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { CardCatalogStore } from '../../application/card-catalog.store';
import type { WorkflowDocumentStore } from '../../application/workflow-document.store';
import type { CardCatalog } from '../../domain/card-catalog';
import type { CanvasEngine, CanvasEngineState } from '../../domain/canvas-engine';
import { CANVAS_ENGINE } from './canvas-engine.token';

@Component({
  selector: 'app-tasker-canvas',
  imports: [],
  templateUrl: './canvas.html',
  styleUrl: './canvas.scss',
})
export class Canvas implements OnDestroy {
  readonly store = input.required<WorkflowDocumentStore>();
  private readonly catalog = inject(CardCatalogStore).catalog;
  private readonly createEngine = inject(CANVAS_ENGINE);
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private engine: CanvasEngine | null = null;
  private enginePromise: Promise<CanvasEngine> | null = null;
  private destroyed = false;

  constructor() {
    effect(() => {
      const store = this.store();
      const catalog = this.catalog();
      if (!catalog) return;
      const state = stateOf(store, catalog);

      if (!this.enginePromise) {
        untracked(() => this.start(state));
        return;
      }
      this.engine?.sync(state);
    });
  }

  fitView(): void {
    void this.enginePromise?.then((engine) => engine.fitView());
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    void this.enginePromise?.then((engine) => engine.destroy());
  }

  private start(state: CanvasEngineState): void {
    this.enginePromise = Promise.resolve(this.createEngine()).then(async (engine) => {
      if (this.destroyed) return engine;
      await engine.mount(this.host().nativeElement, {
        onMove: (id, x, y) => this.store().moveCard(id, x, y),
        onConnect: (fromId, fromPort, toId, suggestedId) =>
          this.store().connect(fromId, fromPort, toId, suggestedId),
        onDisconnect: (id) => this.store().disconnect(id),
        onSelect: (id, additive) => this.store().select(id, additive),
      });
      this.engine = engine;
      const catalog = this.catalog();
      engine.sync(catalog ? stateOf(this.store(), catalog) : state);
      if (state.cards.length > 0) void engine.fitView();
      return engine;
    });
  }
}

function stateOf(store: WorkflowDocumentStore, catalog: CardCatalog): CanvasEngineState {
  return {
    catalog,
    cards: store.cards(),
    connections: store.connections(),
    selectedIds: store.selectedIds(),
    results: store.results(),
  };
}
