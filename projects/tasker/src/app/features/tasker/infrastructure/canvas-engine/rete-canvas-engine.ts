import * as Rete from 'rete';
import { AreaPlugin, type RenderSignal } from 'rete-area-plugin';
import { ConnectionPlugin, Presets as ConnectionPresets } from 'rete-connection-plugin';
import { cardAppearance } from '../../domain/card-appearance';
import { CardCatalog } from '../../domain/card-catalog';
import type {
  CanvasEngine,
  CanvasEngineCallbacks,
  CanvasEngineState,
} from '../../domain/canvas-engine';
import {
  cardSubtitle,
  cardTitle,
  type WorkflowCard,
  type WorkflowConnection,
} from '../../domain/workflow';
import { injectCanvasEngineStyles } from './rete-canvas-engine.styles';

const NODE_WIDTH = 220;
const NODE_HEIGHT = 92;

type Position = { x: number; y: number };
type Node = Rete.ClassicPreset.Node;
type Connection = Rete.ClassicPreset.Connection<Node, Node> & { isPseudo?: boolean };
type Schemes = Rete.GetSchemes<Node, Connection>;
type SocketRenderSignal = RenderSignal<
  'socket',
  { nodeId: string; side: 'input' | 'output'; key: string }
>;

interface RenderData {
  readonly type: string;
  readonly element: HTMLElement;
  readonly payload?: unknown;
  readonly start?: Position;
  readonly end?: Position;
}

const socket = new Rete.ClassicPreset.Socket('card');

const EMPTY: CanvasEngineState = {
  catalog: new CardCatalog([]),
  cards: [],
  connections: [],
  selectedIds: [],
  results: {},
};

export class ReteCanvasEngine implements CanvasEngine {
  private editor?: Rete.NodeEditor<Schemes>;
  private area?: AreaPlugin<Schemes, SocketRenderSignal>;
  private callbacks?: CanvasEngineCallbacks;

  private state: CanvasEngineState = EMPTY;
  private pending: CanvasEngineState | null = null;
  private signatures = new Map<string, string>();
  private selectedIds = new Set<string>();
  private placing = new Set<string>();

  async mount(host: HTMLElement, callbacks: CanvasEngineCallbacks): Promise<void> {
    injectCanvasEngineStyles();
    host.classList.add('tasker-rete-canvas-host');
    this.callbacks = callbacks;

    const editor = new Rete.NodeEditor<Schemes>();
    const area = new AreaPlugin<Schemes, SocketRenderSignal>(host);
    const connection = new ConnectionPlugin<Schemes>();

    editor.use(area);
    area.use(connection);
    connection.addPreset(ConnectionPresets.classic.setup());

    area.addPipe((context) => {
      if (context.type === 'render') this.render(context.data as RenderData);
      if (context.type === 'nodetranslated') this.handleTranslated(context.data.id);
      return context;
    });

    editor.addPipe((context) => {
      if (context.type === 'connectioncreated') {
        const created = context.data;
        this.callbacks?.onConnect(
          created.source,
          String(created.sourceOutput),
          created.target,
          created.id,
        );
      }
      if (context.type === 'connectionremoved') {
        this.callbacks?.onDisconnect(context.data.id);
      }
      return context;
    });

    host.addEventListener('pointerdown', (event) => {
      if (event.target === host) this.callbacks?.onSelect(null, false);
    });

    this.editor = editor;
    this.area = area;

    if (this.pending) {
      const state = this.pending;
      this.pending = null;
      await this.apply(state);
    }
  }

  sync(state: CanvasEngineState): void {
    if (!this.editor || !this.area) {
      this.pending = state;
      return;
    }
    void this.apply(state);
  }

  async fitView(): Promise<void> {
    const area = this.area;
    if (!area || this.state.cards.length === 0) return;

    const xs = this.state.cards.flatMap((card) => [card.x, card.x + NODE_WIDTH]);
    const ys = this.state.cards.flatMap((card) => [card.y, card.y + NODE_HEIGHT]);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    const boxWidth = Math.max(1, right - left);
    const boxHeight = Math.max(1, bottom - top);

    const rect = area.container.getBoundingClientRect();
    const padding = 80;
    const scale = Math.min((rect.width - padding) / boxWidth, (rect.height - padding) / boxHeight);
    const k = Math.min(1, Math.max(0.2, scale));

    const centerX = (left + right) / 2;
    const centerY = (top + bottom) / 2;

    await area.area.zoom(k);
    await area.area.translate(rect.width / 2 - centerX * k, rect.height / 2 - centerY * k);
  }

  destroy(): void {
    this.area?.destroy();
  }

  private async apply(state: CanvasEngineState): Promise<void> {
    const editor = this.editor;
    const area = this.area;
    if (!editor || !area) return;

    const previous = this.state;
    this.state = state;

    const cardIds = new Set(state.cards.map((card) => card.id));
    const previousIds = new Set(previous.cards.map((card) => card.id));

    for (const card of previous.cards) {
      if (!cardIds.has(card.id)) await this.removeNode(card.id);
    }
    for (const card of state.cards) {
      if (!previousIds.has(card.id)) await this.addNode(card);
    }

    const connectionIds = new Set(state.connections.map((item) => item.id));
    const previousConnectionIds = new Set(previous.connections.map((item) => item.id));

    for (const item of previous.connections) {
      if (!connectionIds.has(item.id) && editor.getConnection(item.id)) {
        await editor.removeConnection(item.id);
      }
    }
    for (const item of state.connections) {
      if (!previousConnectionIds.has(item.id)) await this.addConnection(item);
    }

    for (const card of state.cards) {
      const view = area.nodeViews.get(card.id);
      if (view && (view.position.x !== card.x || view.position.y !== card.y)) {
        await this.place(card);
      }

      const signature = JSON.stringify({
        label: card.label,
        config: card.config,
        result: state.results[card.id],
      });
      if (this.signatures.get(card.id) !== signature) {
        this.signatures.set(card.id, signature);
        await area.update('node', card.id);
      }
    }

    const nextSelected = new Set(state.selectedIds);
    const changed = [
      ...[...this.selectedIds].filter((id) => !nextSelected.has(id)),
      ...[...nextSelected].filter((id) => !this.selectedIds.has(id)),
    ];
    this.selectedIds = nextSelected;
    for (const id of changed) {
      if (editor.getNode(id)) await area.update('node', id);
    }

    for (const item of state.connections) {
      await area.update('connection', item.id);
    }
  }

  private async addNode(card: WorkflowCard): Promise<void> {
    const editor = this.editor;
    const area = this.area;
    if (!editor || !area) return;
    const { catalog } = this.state;
    const kind = card.config.kind;
    const node = new Rete.ClassicPreset.Node(catalog.spec(kind)?.label ?? kind);
    node.id = card.id;
    for (const port of catalog.inputs(kind)) {
      node.addInput(port, new Rete.ClassicPreset.Input(socket, port));
    }
    for (const port of catalog.outputs(kind)) {
      node.addOutput(port, new Rete.ClassicPreset.Output(socket, port));
    }
    this.placing.add(card.id);
    try {
      await editor.addNode(node);
    } finally {
      this.placing.delete(card.id);
    }
    await this.place(card);
  }

  private async place(card: WorkflowCard): Promise<void> {
    this.placing.add(card.id);
    try {
      await this.area?.translate(card.id, { x: card.x, y: card.y });
    } finally {
      this.placing.delete(card.id);
    }
  }

  private async removeNode(id: string): Promise<void> {
    const editor = this.editor;
    if (!editor) return;
    for (const connection of editor.getConnections()) {
      if (connection.source === id || connection.target === id) {
        await editor.removeConnection(connection.id);
      }
    }
    if (editor.getNode(id)) await editor.removeNode(id);
  }

  private async addConnection(item: WorkflowConnection): Promise<void> {
    const editor = this.editor;
    if (!editor || editor.getConnection(item.id)) return;
    const source = editor.getNode(item.fromId);
    const target = editor.getNode(item.toId);
    const input = Object.keys(target?.inputs ?? {})[0];
    if (!source || !target || !input || !(item.fromPort in source.outputs)) return;
    const edge = new Rete.ClassicPreset.Connection(source, item.fromPort, target, input);
    edge.id = item.id;
    await editor.addConnection(edge);
  }

  private handleTranslated(id: string): void {
    const area = this.area;
    if (!area) return;
    const view = area.nodeViews.get(id);
    if (view && !this.placing.has(id)) this.callbacks?.onMove(id, view.position.x, view.position.y);
    for (const connection of this.state.connections) {
      if (connection.fromId === id || connection.toId === id)
        void area.update('connection', connection.id);
    }
  }

  private render(data: RenderData): void {
    if (data.type === 'node') this.renderNode(data.element, data.payload as Node);
    if (data.type === 'connection') {
      this.renderConnection(data.element, data.payload as Connection, data.start, data.end);
    }
  }

  private renderNode(element: HTMLElement, node: Node): void {
    const card = this.state.cards.find((candidate) => candidate.id === node.id);
    if (!card) return;
    const { catalog } = this.state;
    const spec = catalog.spec(card.config.kind);
    const look = cardAppearance(card.config.kind, spec);
    const result = this.state.results[card.id];
    const classes = ['tasker-rete-node'];
    if (this.state.selectedIds.includes(card.id)) classes.push('tasker-rete-node--selected');
    if (spec?.container) classes.push('tasker-rete-node--group');

    element.className = classes.join(' ');
    element.style.width = `${NODE_WIDTH}px`;
    element.style.height = `${NODE_HEIGHT}px`;
    element.replaceChildren();

    const body = document.createElement('div');
    body.className = 'tasker-rete-node__body';

    const icon = document.createElement('span');
    icon.className = 'tasker-rete-node__icon';
    icon.style.background = `${look.color}22`;
    icon.style.color = look.color;
    icon.innerHTML = iconMarkup(look.icon);

    const text = document.createElement('span');
    text.className = 'tasker-rete-node__text';
    const title = document.createElement('span');
    title.className = 'tasker-rete-node__title';
    title.textContent = cardTitle(card, spec);
    const subtitle = document.createElement('span');
    subtitle.className = 'tasker-rete-node__subtitle';
    subtitle.textContent = cardSubtitle(card, catalog);
    text.append(title, subtitle);

    const status = document.createElement('span');
    status.className = `tasker-rete-node__status tasker-rete-node__status--${result?.status ?? 'idle'}`;

    body.append(icon, text, status);
    body.addEventListener('pointerdown', (event) => {
      this.callbacks?.onSelect(card.id, event.shiftKey || event.metaKey || event.ctrlKey);
    });
    element.appendChild(body);

    this.renderPorts(element, node.id, 'input', Object.keys(node.inputs));
    this.renderPorts(element, node.id, 'output', Object.keys(node.outputs));
  }

  private renderPorts(
    element: HTMLElement,
    nodeId: string,
    side: 'input' | 'output',
    keys: readonly string[],
  ): void {
    keys.forEach((key, index) => {
      const port = document.createElement('div');
      port.className = `tasker-rete-node__port tasker-rete-node__port--${side}`;
      port.style.top = `${portOffset(index, keys.length)}px`;
      port.title = key;
      element.appendChild(port);
      if (side === 'output' && keys.length > 1) {
        const label = document.createElement('span');
        label.className = 'tasker-rete-node__port-label';
        label.style.top = `${portOffset(index, keys.length)}px`;
        label.textContent = key;
        element.appendChild(label);
      }
      this.area?.emit({
        type: 'render',
        data: { type: 'socket', element: port, nodeId, side, key },
      });
    });
  }

  private renderConnection(
    element: HTMLElement,
    connection: Connection,
    start?: Position,
    end?: Position,
  ): void {
    element.className = `tasker-rete-connection${connection.isPseudo ? ' tasker-rete-connection--preview' : ''}`;
    const from =
      start ?? this.portPosition(connection.source, 'output', String(connection.sourceOutput));
    const to = end ?? this.portPosition(connection.target, 'input', String(connection.targetInput));
    const dx = Math.max(60, Math.abs(to.x - from.x) / 2);
    const d = `M ${from.x} ${from.y} C ${from.x + dx} ${from.y}, ${to.x - dx} ${to.y}, ${to.x} ${to.y}`;

    element.replaceChildren();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.style.position = 'absolute';
    svg.style.inset = '0';
    svg.style.overflow = 'visible';
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', 'tasker-rete-connection__path');
    path.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!connection.isPseudo) this.callbacks?.onDisconnect(connection.id);
    });
    svg.appendChild(path);
    element.appendChild(svg);
  }

  private portPosition(nodeId: string, side: 'output' | 'input', key: string): Position {
    const view = this.area?.nodeViews.get(nodeId);
    const position = view?.position ?? { x: 0, y: 0 };
    const node = this.editor?.getNode(nodeId);
    const keys = Object.keys((side === 'output' ? node?.outputs : node?.inputs) ?? {});
    const y = position.y + portOffset(Math.max(0, keys.indexOf(key)), Math.max(1, keys.length));
    return side === 'output' ? { x: position.x + NODE_WIDTH, y } : { x: position.x, y };
  }
}

function portOffset(index: number, count: number): number {
  return (NODE_HEIGHT * (index + 1)) / (count + 1);
}

function iconMarkup(paths: readonly string[]): string {
  const body = paths.map((d) => `<path d="${d}"></path>`).join('');
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
