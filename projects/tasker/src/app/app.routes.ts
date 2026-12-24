import { Routes } from '@angular/router';
import { requireAccess, requireAdmin } from '@shell/application/access.guard';

export const TASKER_ACCESS = 'app:tasker';

export const routes: Routes = [
  {
    path: 'appearance',
    loadComponent: () => import('@shell/appearance/appearance-page').then((m) => m.AppearancePage),
  },
  {
    path: '',
    canMatch: [requireAccess(TASKER_ACCESS)],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/tasker/pages/tasker-page/tasker-page').then((m) => m.TaskerPage),
      },
      {
        path: 'workflows',
        loadComponent: () =>
          import('./features/tasker/pages/workflows-page/workflows-page').then(
            (m) => m.WorkflowsPage,
          ),
      },
      {
        path: 'events',
        loadComponent: () =>
          import('./features/tasker/pages/events-page/events-page').then((m) => m.EventsPage),
      },
      {
        path: 'admin',
        canMatch: [requireAdmin],
        loadComponent: () =>
          import('./features/tasker/pages/admin-page/admin-page').then((m) => m.TaskerAdminPage),
      },
      { path: '**', redirectTo: '' },
    ],
  },
  {
    path: '**',
    data: { access: TASKER_ACCESS },
    loadComponent: () => import('@shell/no-access/no-access').then((m) => m.NoAccess),
  },
];
