import { Injectable, InjectionToken, inject } from '@angular/core';
import { GatewaySession } from '@shared/infrastructure/gateway-session';
import { isLayoutNode, type LayoutNode } from '../../domain/pane-layout';
import { UNTITLED_WORKFLOW, sanitizeGraph, type WorkflowDraft } from '../../domain/workflow';

export interface DocumentDraft extends WorkflowDraft {
  readonly dirty: boolean;
  readonly persisted: boolean;
}

export interface WorkspaceSession {
  readonly layout: LayoutNode;
  readonly activeGroupId: string;
  readonly documents: readonly DocumentDraft[];
}

const SESSION_KEY = 'homelab-ui.tasker.canvases';

export const TASKER_LOCAL_STORAGE = new InjectionToken<Storage | null>('TASKER_LOCAL_STORAGE', {
  factory: () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  },
});

@Injectable({ providedIn: 'root' })
export class WorkspaceSessionStorage {
  private readonly storage = inject(TASKER_LOCAL_STORAGE);
  private readonly session = inject(GatewaySession);

  private get key(): string {
    const username = this.session.user()?.username;
    return username ? `${SESSION_KEY}.${username}` : SESSION_KEY;
  }

  read(): WorkspaceSession | null {
    const saved = readJson(this.storage, this.key) as Partial<WorkspaceSession> | null;
    if (!saved || !isLayoutNode(saved.layout) || !Array.isArray(saved.documents)) return null;
    const documents = saved.documents
      .filter((draft) => typeof draft?.id === 'string')
      .map((draft) => ({
        id: draft.id,
        name: typeof draft.name === 'string' ? draft.name : UNTITLED_WORKFLOW,
        description: typeof draft.description === 'string' ? draft.description : '',
        ...sanitizeGraph(draft),
        dirty: draft.dirty === true,
        persisted: draft.persisted === true,
      }));
    return {
      layout: saved.layout,
      activeGroupId: typeof saved.activeGroupId === 'string' ? saved.activeGroupId : '',
      documents,
    };
  }

  write(session: WorkspaceSession): void {
    try {
      this.storage?.setItem(this.key, JSON.stringify(session));
    } catch {
      return;
    }
  }
}

function readJson(storage: Storage | null, key: string): unknown {
  try {
    return JSON.parse(storage?.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
