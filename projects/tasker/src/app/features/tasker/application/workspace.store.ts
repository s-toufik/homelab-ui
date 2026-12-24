import { Injectable, computed, effect, inject, signal } from '@angular/core';
import type { CardConfig } from '../domain/card-catalog';
import {
  activateTab,
  addTab,
  allGroups,
  closeTab,
  createGroup,
  findGroup,
  groupOf,
  moveTab,
  openTabs,
  resizeSplit,
  type DropEdge,
  type LayoutNode,
} from '../domain/pane-layout';
import {
  UNTITLED_WORKFLOW,
  summaryOf,
  type WorkflowDraft,
  type WorkflowSummary,
} from '../domain/workflow';
import {
  WorkspaceSessionStorage,
  type DocumentDraft,
} from '../infrastructure/storage/workspace-session.storage';
import { CardCatalogStore } from './card-catalog.store';
import type { ListState } from './list-state';
import { RunLauncher } from './run-launcher';
import { TASKER_CONFIRM, TASKER_ID, WORKFLOW_REPOSITORY } from './tasker-tokens';
import { WorkflowDocumentStore } from './workflow-document.store';

const SESSION_WRITE_DELAY_MS = 300;

@Injectable({ providedIn: 'root' })
export class WorkspaceStore {
  private readonly repository = inject(WORKFLOW_REPOSITORY);
  private readonly session = inject(WorkspaceSessionStorage);
  private readonly launcher = inject(RunLauncher);
  private readonly confirm = inject(TASKER_CONFIRM);
  private readonly newId = inject(TASKER_ID);
  private readonly cardCatalog = inject(CardCatalogStore);
  private writeTimer: ReturnType<typeof setTimeout> | null = null;

  readonly catalog = this.cardCatalog.catalog;
  readonly documents = signal<ReadonlyMap<string, WorkflowDocumentStore>>(new Map());
  readonly layout = signal<LayoutNode>(createGroup('pane'));
  readonly activeGroupId = signal('pane');
  readonly dragging = signal(false);

  readonly workflows = signal<readonly WorkflowSummary[]>([]);
  readonly listState = signal<ListState>('loading');
  readonly listError = signal<string | null>(null);

  readonly editable = computed(() =>
    this.workflows().filter((workflow) => workflow.state !== 'ARCHIVED'),
  );
  readonly activeGroup = computed(
    () => findGroup(this.layout(), this.activeGroupId()) ?? allGroups(this.layout())[0],
  );
  readonly activeDocument = computed(() => {
    const active = this.activeGroup()?.active;
    return active ? (this.documents().get(active) ?? null) : null;
  });

  constructor() {
    this.restore();
    effect(() => {
      const session = {
        layout: this.layout(),
        activeGroupId: this.activeGroupId(),
        documents: [...this.documents().values()].map((document) => document.snapshot()),
      };
      if (this.writeTimer) clearTimeout(this.writeTimer);
      this.writeTimer = setTimeout(() => this.session.write(session), SESSION_WRITE_DELAY_MS);
    });
    void this.refreshList();
  }

  document(id: string): WorkflowDocumentStore | null {
    return this.documents().get(id) ?? null;
  }

  focusGroup(groupId: string): void {
    if (findGroup(this.layout(), groupId)) this.activeGroupId.set(groupId);
  }

  activateTab(groupId: string, docId: string): void {
    this.layout.update((layout) => activateTab(layout, docId));
    this.focusGroup(groupId);
  }

  newCanvas(groupId = this.activeGroup().id): WorkflowDocumentStore {
    const document = this.createDocument();
    this.layout.update((layout) => addTab(layout, groupId, document.id));
    this.focusGroup(groupId);
    return document;
  }

  splitWithNewCanvas(groupId: string, edge: Exclude<DropEdge, 'center'>): void {
    const document = this.createDocument();
    this.placeTab(document.id, groupId, edge);
  }

  addCard(kind: string): void {
    const catalog = this.catalog();
    if (catalog) this.addCardWithConfig(catalog.defaultConfig(kind));
  }

  addCardWithConfig(config: CardConfig, label?: string): void {
    (this.activeDocument() ?? this.newCanvas()).addCard(config, label);
  }

  wrapSelected(kind: string, name: string): void {
    const catalog = this.catalog();
    if (catalog) this.activeDocument()?.wrapSelected({ ...catalog.defaultConfig(kind), name });
  }

  unwrap(id: string): void {
    const catalog = this.catalog();
    if (catalog) this.activeDocument()?.unwrap(id, (kind) => catalog.outputs(kind)[0]);
  }

  moveTab(docId: string, groupId: string, edge: DropEdge): void {
    if (!this.documents().has(docId)) return;
    this.placeTab(docId, groupId, edge);
  }

  async openWorkflow(id: string, groupId = this.activeGroup().id, edge: DropEdge = 'center') {
    if (this.documents().has(id)) {
      const group = groupOf(this.layout(), id);
      if (group && edge === 'center') {
        this.activateTab(group.id, id);
      } else {
        this.placeTab(id, groupId, edge);
      }
      return;
    }

    try {
      const saved = await this.repository.get(id);
      const store = this.toStore({ ...saved, dirty: false, persisted: true });
      store.applySaved(saved);
      this.register(store);
      this.placeTab(id, groupId, edge);
    } catch (error) {
      this.listError.set((error as Error).message);
    }
  }

  closeTab(docId: string): void {
    const document = this.documents().get(docId);
    if (!document) return;
    if (document.dirty() && !this.confirm(`Discard unsaved changes to "${document.name()}"?`)) {
      return;
    }
    this.layout.update((layout) => closeTab(layout, docId));
    this.documents.update((documents) => {
      const next = new Map(documents);
      next.delete(docId);
      return next;
    });
    if (!findGroup(this.layout(), this.activeGroupId())) {
      this.activeGroupId.set(allGroups(this.layout())[0].id);
    }
  }

  resizeSplit(splitId: string, sizes: readonly number[]): void {
    this.layout.update((layout) => resizeSplit(layout, splitId, sizes));
  }

  async save(docId: string): Promise<void> {
    const document = this.documents().get(docId);
    if (!document || document.saving()) return;
    document.saving.set(true);
    try {
      const saved = await this.repository.save(document.toDraft());
      document.applySaved(saved);
      const summary = summaryOf(saved);
      this.workflows.update((workflows) => [
        summary,
        ...workflows.filter((workflow) => workflow.id !== summary.id),
      ]);
    } catch (error) {
      document.saveError.set((error as Error).message);
    } finally {
      document.saving.set(false);
    }
  }

  async deleteWorkflow(id: string): Promise<void> {
    const summary = this.workflows().find((workflow) => workflow.id === id);
    const name = summary?.name ?? UNTITLED_WORKFLOW;
    if (!this.confirm(`Delete "${name}"? Its queued and running runs are cancelled.`)) return;
    try {
      await this.repository.remove(id);
      this.workflows.update((workflows) => workflows.filter((workflow) => workflow.id !== id));
      this.documents().get(id)?.markUnpersisted();
    } catch (error) {
      this.listError.set((error as Error).message);
    }
  }

  async refreshList(): Promise<void> {
    this.listState.set('loading');
    this.listError.set(null);
    try {
      this.workflows.set(await this.repository.list());
      this.listState.set('ready');
    } catch (error) {
      this.listError.set((error as Error).message);
      this.listState.set('error');
    }
  }

  private placeTab(docId: string, groupId: string, edge: DropEdge): void {
    this.layout.update((layout) => moveTab(layout, docId, groupId, edge, this.newId));
    const group = groupOf(this.layout(), docId);
    if (group) this.activateTab(group.id, docId);
  }

  private restore(): void {
    const saved = this.session.read();
    if (saved && saved.documents.length > 0) {
      const stores = saved.documents.map((draft) => this.toStore(draft));
      const ids = new Set(stores.map((store) => store.id));
      let layout = saved.layout;
      for (const tab of openTabs(layout)) {
        if (!ids.has(tab)) layout = closeTab(layout, tab);
      }
      const open = new Set(openTabs(layout));
      this.documents.set(
        new Map(stores.filter((store) => open.has(store.id)).map((s) => [s.id, s])),
      );
      this.layout.set(layout);
      this.activeGroupId.set(
        findGroup(layout, saved.activeGroupId) ? saved.activeGroupId : allGroups(layout)[0].id,
      );
      if (open.size > 0) return;
    }

    const document = this.createDocument();
    const group = createGroup(this.newId(), [document.id]);
    this.layout.set(group);
    this.activeGroupId.set(group.id);
  }

  private createDocument(): WorkflowDocumentStore {
    const empty: WorkflowDraft = {
      id: this.newId(),
      name: UNTITLED_WORKFLOW,
      description: '',
      cards: [],
      connections: [],
    };
    const store = this.toStore({ ...empty, dirty: false, persisted: false });
    this.register(store);
    return store;
  }

  private register(store: WorkflowDocumentStore): void {
    this.documents.update((documents) => new Map(documents).set(store.id, store));
  }

  private toStore(draft: DocumentDraft): WorkflowDocumentStore {
    return new WorkflowDocumentStore(draft, this.launcher, this.newId);
  }
}
