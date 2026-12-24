import { InjectionToken } from '@angular/core';
import { newId } from '@shared/utils/uuid';
import type {
  CardCatalogRepository,
  CardFavoriteRepository,
  RunRepository,
  TaskerAdminRepository,
  WorkflowRepository,
} from '../domain/repositories';

export const CARD_CATALOG_REPOSITORY = new InjectionToken<CardCatalogRepository>(
  'CARD_CATALOG_REPOSITORY',
);

export const WORKFLOW_REPOSITORY = new InjectionToken<WorkflowRepository>('WORKFLOW_REPOSITORY');

export const CARD_FAVORITE_REPOSITORY = new InjectionToken<CardFavoriteRepository>(
  'CARD_FAVORITE_REPOSITORY',
);

export const RUN_REPOSITORY = new InjectionToken<RunRepository>('RUN_REPOSITORY');

export const TASKER_ADMIN_REPOSITORY = new InjectionToken<TaskerAdminRepository>(
  'TASKER_ADMIN_REPOSITORY',
);

export const TASKER_WAIT = new InjectionToken<(ms: number) => Promise<void>>('TASKER_WAIT', {
  factory: () => (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
});

export const TASKER_CONFIRM = new InjectionToken<(message: string) => boolean>('TASKER_CONFIRM', {
  factory: () => (message) => globalThis.confirm?.(message) ?? true,
});

export const TASKER_ID = new InjectionToken<() => string>('TASKER_ID', {
  factory: () => newId,
});
