import { DEFAULT_PORT, type CardCatalog, type CardConfig, type CardSpec } from './card-catalog';

export interface WorkflowCard {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly label?: string;
  readonly config: CardConfig;
}

export interface WorkflowConnection {
  readonly id: string;
  readonly fromId: string;
  readonly toId: string;
  readonly fromPort: string;
}

export interface WorkflowGraph {
  readonly cards: readonly WorkflowCard[];
  readonly connections: readonly WorkflowConnection[];
}

export interface WorkflowDraft extends WorkflowGraph {
  readonly id: string;
  readonly name: string;
  readonly description: string;
}

export const WORKFLOW_STATES = ['ACTIVE', 'PAUSED', 'ARCHIVED'] as const;
export type WorkflowState = (typeof WORKFLOW_STATES)[number];

export interface WorkflowSchedule {
  readonly cron: string;
  readonly timezone: string;
  readonly nextRunAt: string | null;
  readonly lastRunAt: string | null;
}

export interface WorkflowSummary {
  readonly id: string;
  readonly owner: string;
  readonly name: string;
  readonly description: string;
  readonly state: WorkflowState;
  readonly version: number;
  readonly updatedAt: string;
  readonly nextRunAt: string | null;
  readonly lastRunAt: string | null;
}

export interface Workflow extends WorkflowDraft {
  readonly owner: string;
  readonly state: WorkflowState;
  readonly version: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly problems: readonly string[];
  readonly runnable: boolean;
  readonly schedule: WorkflowSchedule | null;
}

export interface CardBody extends WorkflowGraph {
  readonly inputIds: readonly string[];
  readonly outputIds: readonly string[];
}

export type CardStatus = 'idle' | 'running' | 'success' | 'error' | 'skipped' | 'cancelled';

export interface CardResult {
  readonly status: CardStatus;
  readonly output?: unknown;
  readonly error?: string;
}

export const UNTITLED_WORKFLOW = 'Untitled workflow';
export const MAX_NAME_LENGTH = 200;

export function summaryOf(workflow: Workflow): WorkflowSummary {
  return {
    id: workflow.id,
    owner: workflow.owner,
    name: workflow.name,
    description: workflow.description,
    state: workflow.state,
    version: workflow.version,
    updatedAt: workflow.updatedAt,
    nextRunAt: workflow.schedule?.nextRunAt ?? null,
    lastRunAt: workflow.schedule?.lastRunAt ?? null,
  };
}

export function workflowName(name: string): string {
  return name.trim().slice(0, MAX_NAME_LENGTH) || UNTITLED_WORKFLOW;
}

export function cardTitle(card: Pick<WorkflowCard, 'label' | 'config'>, spec: CardSpec | null) {
  const label = card.label?.trim();
  if (label) return label;
  const name = card.config['name'];
  if (spec?.container && typeof name === 'string' && name.trim()) return name.trim();
  return spec?.label ?? card.config.kind;
}

export function cardSubtitle(card: Pick<WorkflowCard, 'config'>, catalog: CardCatalog): string {
  const body = bodyOf(card.config);
  if (body) return `${body.cards.length} cards inside`;
  const fields = catalog.visibleFields(card.config);
  const shown = [...fields.filter((field) => field.required), ...fields].find((field) => {
    const value = card.config[field.name];
    return (typeof value === 'string' && value.trim() !== '') || typeof value === 'number';
  });
  if (shown) return `${shown.label}: ${String(card.config[shown.name]).trim()}`;
  return catalog.spec(card.config.kind)?.description ?? card.config.kind;
}

export function bodyOf(config: CardConfig): CardBody | null {
  if (!Array.isArray(config['cards'])) return null;
  const graph = sanitizeGraph({ cards: config['cards'], connections: config['connections'] });
  return {
    ...graph,
    inputIds: stringList(config['inputIds']),
    outputIds: stringList(config['outputIds']),
  };
}

export function sanitizeGraph(raw: { cards?: unknown; connections?: unknown }): WorkflowGraph {
  const cards = (Array.isArray(raw.cards) ? raw.cards : []).filter(isCard).map((card) => ({
    ...card,
    x: Number(card.x) || 0,
    y: Number(card.y) || 0,
  }));
  const ids = new Set(cards.map((card) => card.id));
  const connections = (Array.isArray(raw.connections) ? raw.connections : [])
    .filter(
      (connection: Partial<WorkflowConnection>) =>
        typeof connection?.id === 'string' &&
        ids.has(connection.fromId ?? '') &&
        ids.has(connection.toId ?? ''),
    )
    .map((connection: Partial<WorkflowConnection>) => ({
      id: connection.id!,
      fromId: connection.fromId!,
      toId: connection.toId!,
      fromPort: connection.fromPort || DEFAULT_PORT,
    }));
  return { cards, connections };
}

function isCard(value: unknown): value is WorkflowCard {
  const card = value as Partial<WorkflowCard> | null;
  return typeof card?.id === 'string' && typeof card?.config?.kind === 'string';
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
}
