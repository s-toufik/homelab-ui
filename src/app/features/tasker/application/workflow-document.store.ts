import { computed, signal } from '@angular/core';
import type { CardConfig } from '../domain/card-catalog';
import { cardResults, type RunDraft, type RunStatus } from '../domain/run';
import { unwrapCard, wrapCards, type FirstPort } from '../domain/wrapping';
import {
  type CardResult,
  type Workflow,
  type WorkflowCard,
  type WorkflowConnection,
  type WorkflowDraft,
  type WorkflowGraph,
  type WorkflowSchedule,
  type WorkflowState,
} from '../domain/workflow';
import type { DocumentDraft } from '../infrastructure/storage/workspace-session.storage';
import type { RunLauncher } from './run-launcher';

const COLUMN_GAP = 260;
const ROW_GAP = 130;

export class WorkflowDocumentStore {
  readonly id: string;
  readonly name;
  readonly description;
  readonly cards;
  readonly connections;
  readonly selectedIds = signal<readonly string[]>([]);
  readonly results = signal<Readonly<Record<string, CardResult>>>({});
  readonly running = signal(false);
  readonly runId = signal<string | null>(null);
  readonly runStatus = signal<RunStatus | null>(null);
  readonly runError = signal<string | null>(null);
  readonly dirty;
  readonly persisted;
  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);
  readonly state = signal<WorkflowState | null>(null);
  readonly problems = signal<readonly string[]>([]);
  readonly schedule = signal<WorkflowSchedule | null>(null);

  readonly selectedCards = computed(() => {
    const ids = new Set(this.selectedIds());
    return this.cards().filter((card) => ids.has(card.id));
  });
  readonly selectedCard = computed(() => {
    const selected = this.selectedCards();
    return selected.length === 1 ? selected[0] : null;
  });
  readonly archived = computed(() => this.state() === 'ARCHIVED');

  constructor(
    draft: DocumentDraft,
    private readonly launcher: RunLauncher,
    private readonly newId: () => string,
  ) {
    this.id = draft.id;
    this.name = signal(draft.name);
    this.description = signal(draft.description);
    this.cards = signal<readonly WorkflowCard[]>(draft.cards);
    this.connections = signal<readonly WorkflowConnection[]>(draft.connections);
    this.dirty = signal(draft.dirty);
    this.persisted = signal(draft.persisted);
  }

  rename(name: string): void {
    this.name.set(name);
    this.touch();
  }

  describe(description: string): void {
    this.description.set(description);
    this.touch();
  }

  addCard(config: CardConfig, label?: string): string {
    const index = this.cards().length;
    const name = label?.trim();
    const card: WorkflowCard = {
      id: this.newId(),
      x: 40 + (index % 4) * COLUMN_GAP,
      y: 40 + Math.floor(index / 4) * 150,
      ...(name ? { label: name } : {}),
      config,
    };
    this.cards.update((cards) => [...cards, card]);
    this.selectedIds.set([card.id]);
    this.touch();
    return card.id;
  }

  moveCard(id: string, x: number, y: number): void {
    const card = this.cards().find((candidate) => candidate.id === id);
    if (!card || (card.x === x && card.y === y)) return;
    this.cards.update((cards) =>
      cards.map((candidate) => (candidate.id === id ? { ...candidate, x, y } : candidate)),
    );
    this.touch();
  }

  removeSelected(): void {
    const removed = new Set(this.selectedIds());
    if (removed.size === 0) return;
    this.cards.update((cards) => cards.filter((card) => !removed.has(card.id)));
    this.connections.update((connections) =>
      connections.filter(
        (connection) => !removed.has(connection.fromId) && !removed.has(connection.toId),
      ),
    );
    this.selectedIds.set([]);
    this.touch();
  }

  renameCard(id: string, label: string): void {
    const name = label.trim();
    this.cards.update((cards) =>
      cards.map((card) => {
        if (card.id !== id) return card;
        const { label: _previous, ...rest } = card;
        return name ? { ...rest, label: name } : rest;
      }),
    );
    this.touch();
  }

  setField(id: string, field: string, value: unknown): void {
    this.cards.update((cards) =>
      cards.map((card) => {
        if (card.id !== id) return card;
        const config: Record<string, unknown> = { ...card.config };
        if (value === null || value === undefined) delete config[field];
        else config[field] = value;
        return { ...card, config: { ...config, kind: card.config.kind } };
      }),
    );
    this.touch();
  }

  select(id: string | null, additive = false): void {
    if (id === null) {
      this.selectedIds.set([]);
      return;
    }
    if (!additive) {
      this.selectedIds.set([id]);
      return;
    }
    this.selectedIds.update((ids) =>
      ids.includes(id) ? ids.filter((candidate) => candidate !== id) : [...ids, id],
    );
  }

  connect(fromId: string, fromPort: string, toId: string, suggestedId?: string): void {
    if (fromId === toId) return;
    const exists = this.connections().some(
      (connection) =>
        connection.fromId === fromId &&
        connection.toId === toId &&
        connection.fromPort === fromPort,
    );
    if (exists) return;
    this.connections.update((connections) => [
      ...connections,
      { id: suggestedId ?? this.newId(), fromId, toId, fromPort },
    ]);
    this.touch();
  }

  disconnect(id: string): void {
    if (!this.connections().some((connection) => connection.id === id)) return;
    this.connections.update((connections) =>
      connections.filter((connection) => connection.id !== id),
    );
    this.touch();
  }

  wrapSelected(container: CardConfig): string | null {
    const wrapped = wrapCards(this.graph(), this.selectedIds(), container, this.newId);
    if (!wrapped) return null;
    this.applyGraph(wrapped);
    this.selectedIds.set([wrapped.containerId]);
    return wrapped.containerId;
  }

  unwrap(id: string, firstPort: FirstPort): void {
    const before = new Set(this.cards().map((card) => card.id));
    const unwrapped = unwrapCard(this.graph(), id, this.newId, firstPort);
    if (!unwrapped) return;
    this.applyGraph(unwrapped);
    this.selectedIds.set(
      unwrapped.cards.filter((card) => !before.has(card.id)).map((card) => card.id),
    );
  }

  autoLayout(): void {
    const cards = this.cards();
    const connections = this.connections();
    const outgoingOf = (id: string) =>
      connections.filter((connection) => connection.fromId === id).map((c) => c.toId);

    const depth = new Map<string, number>();
    const queue = cards
      .filter((card) => !connections.some((connection) => connection.toId === card.id))
      .map((card) => ({ id: card.id, level: 0 }));
    const visited = new Set<string>();

    while (queue.length > 0) {
      const { id, level } = queue.shift()!;
      if (visited.has(id)) continue;
      visited.add(id);
      depth.set(id, level);
      for (const next of outgoingOf(id)) queue.push({ id: next, level: level + 1 });
    }

    const rows = new Map<number, number>();
    this.cards.set(
      cards.map((card) => {
        const level = depth.get(card.id) ?? 0;
        const row = rows.get(level) ?? 0;
        rows.set(level, row + 1);
        return { ...card, x: 40 + level * COLUMN_GAP, y: 40 + row * ROW_GAP };
      }),
    );
    this.touch();
  }

  async run(): Promise<void> {
    if (this.running()) return;
    this.running.set(true);
    this.results.set({});
    this.runError.set(null);
    try {
      const run =
        this.persisted() && !this.dirty()
          ? await this.launcher.runSaved(this.id)
          : await this.launcher.runDraft(this.toRunDraft());
      this.runId.set(run.id);
      this.runStatus.set(run.status);
      for await (const detail of this.launcher.follow(run.id)) {
        this.results.set(cardResults(detail.steps));
        this.runStatus.set(detail.status);
        if (detail.status === 'FAILED') this.runError.set(detail.error ?? 'The run failed');
      }
    } catch (error) {
      this.runError.set((error as Error).message);
    } finally {
      this.running.set(false);
    }
  }

  async cancelRun(): Promise<void> {
    const id = this.runId();
    if (!id || !this.running()) return;
    try {
      await this.launcher.cancel(id);
    } catch (error) {
      this.runError.set((error as Error).message);
    }
  }

  toDraft(): WorkflowDraft {
    return {
      id: this.id,
      name: this.name(),
      description: this.description(),
      cards: this.cards(),
      connections: this.connections(),
    };
  }

  toRunDraft(): RunDraft {
    return { name: this.name(), cards: this.cards(), connections: this.connections() };
  }

  snapshot(): DocumentDraft {
    return { ...this.toDraft(), dirty: this.dirty(), persisted: this.persisted() };
  }

  applySaved(workflow: Workflow): void {
    this.state.set(workflow.state);
    this.problems.set(workflow.problems);
    this.schedule.set(workflow.schedule);
    this.dirty.set(false);
    this.persisted.set(true);
    this.saveError.set(null);
  }

  markUnpersisted(): void {
    this.persisted.set(false);
    this.state.set(null);
    this.schedule.set(null);
    this.dirty.set(true);
  }

  private graph(): WorkflowGraph {
    return { cards: this.cards(), connections: this.connections() };
  }

  private applyGraph(graph: WorkflowGraph): void {
    this.cards.set(graph.cards);
    this.connections.set(graph.connections);
    this.touch();
  }

  private touch(): void {
    this.dirty.set(true);
  }
}
