import { Provider } from '@angular/core';
import { provideHomelabFeature } from '@shell/application/homelab-features';
import {
  CARD_CATALOG_REPOSITORY,
  CARD_FAVORITE_REPOSITORY,
  RUN_REPOSITORY,
  TASKER_ADMIN_REPOSITORY,
  WORKFLOW_REPOSITORY,
} from './application/tasker-tokens';
import { CANVAS_ENGINE } from './components/canvas/canvas-engine.token';
import { TaskerApiAdminRepository } from './infrastructure/api/tasker-api-admin.repository';
import { TaskerApiCardCatalogRepository } from './infrastructure/api/tasker-api-card-catalog.repository';
import { TaskerApiCardFavoriteRepository } from './infrastructure/api/tasker-api-card-favorite.repository';
import { TaskerApiRunRepository } from './infrastructure/api/tasker-api-run.repository';
import { TaskerApiWorkflowRepository } from './infrastructure/api/tasker-api-workflow.repository';

export function provideTaskerFeature(): Provider[] {
  return [
    provideHomelabFeature(() => ({
      id: 'tasker',
      hue: 'purple',
      access: 'app:tasker',
      label: 'Tasker',
      description: 'Build workflows by connecting cards, run them on a schedule.',
      category: 'Automation',
      color: '#8b5cf6',
      icon: ['M8 6 3 12l5 6', 'M16 6l5 6-5 6'],
      entry: { kind: 'page', path: '/tasker' },
    })),
    { provide: CARD_CATALOG_REPOSITORY, useExisting: TaskerApiCardCatalogRepository },
    { provide: WORKFLOW_REPOSITORY, useExisting: TaskerApiWorkflowRepository },
    { provide: CARD_FAVORITE_REPOSITORY, useExisting: TaskerApiCardFavoriteRepository },
    { provide: RUN_REPOSITORY, useExisting: TaskerApiRunRepository },
    { provide: TASKER_ADMIN_REPOSITORY, useExisting: TaskerApiAdminRepository },
    {
      provide: CANVAS_ENGINE,
      useValue: () =>
        import('./infrastructure/canvas-engine/rete-canvas-engine').then(
          (module) => new module.ReteCanvasEngine(),
        ),
    },
  ];
}
