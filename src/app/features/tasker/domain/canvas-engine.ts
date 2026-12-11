import type { CardCatalog } from './card-catalog';
import type { CardResult, WorkflowCard, WorkflowConnection } from './workflow';

export interface CanvasEngineState {
  readonly catalog: CardCatalog;
  readonly cards: readonly WorkflowCard[];
  readonly connections: readonly WorkflowConnection[];
  readonly selectedIds: readonly string[];
  readonly results: Readonly<Record<string, CardResult>>;
}

export interface CanvasEngineCallbacks {
  readonly onMove: (id: string, x: number, y: number) => void;
  readonly onConnect: (
    fromId: string,
    fromPort: string,
    toId: string,
    suggestedId?: string,
  ) => void;
  readonly onDisconnect: (connectionId: string) => void;
  readonly onSelect: (id: string | null, additive: boolean) => void;
}

export interface CanvasEngine {
  mount(host: HTMLElement, callbacks: CanvasEngineCallbacks): void | Promise<void>;
  sync(state: CanvasEngineState): void;
  fitView(): void | Promise<void>;
  destroy(): void;
}
