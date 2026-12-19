import { Routes } from '@angular/router';
import { requireAccess, requireAdmin } from '@shell/application/access.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./shell/center/center-page').then((m) => m.CenterPage),
  },
  {
    path: 'today',
    loadComponent: () =>
      import('./features/today/pages/today-page/today-page').then((m) => m.TodayPage),
  },
  {
    path: 'assistant',
    loadComponent: () =>
      import('./features/agent/pages/assistant-page/assistant-page').then((m) => m.AssistantPage),
  },
  {
    path: 'assistant/:id',
    loadComponent: () =>
      import('./features/agent/pages/assistant-page/assistant-page').then((m) => m.AssistantPage),
  },
  {
    path: 'agents',
    loadComponent: () =>
      import('./features/agent/pages/agents-page/agents-page').then((m) => m.AgentsPage),
  },
  {
    path: 'appearance',
    loadComponent: () => import('./shell/appearance/appearance-page').then((m) => m.AppearancePage),
  },
  {
    path: 'tasker',
    canMatch: [requireAccess('app:tasker')],
    loadComponent: () =>
      import('./features/tasker/pages/tasker-page/tasker-page').then((m) => m.TaskerPage),
  },
  {
    path: 'tasker/workflows',
    canMatch: [requireAccess('app:tasker')],
    loadComponent: () =>
      import('./features/tasker/pages/workflows-page/workflows-page').then((m) => m.WorkflowsPage),
  },
  {
    path: 'tasker/events',
    canMatch: [requireAccess('app:tasker')],
    loadComponent: () =>
      import('./features/tasker/pages/events-page/events-page').then((m) => m.EventsPage),
  },
  {
    path: 'tasker/admin',
    canMatch: [requireAccess('app:tasker'), requireAdmin],
    loadComponent: () =>
      import('./features/tasker/pages/admin-page/admin-page').then((m) => m.TaskerAdminPage),
  },
  {
    path: 'kitchen',
    canMatch: [requireAccess('app:kitchen')],
    loadComponent: () =>
      import('./features/kitchen/pages/kitchen-page/kitchen-page').then((m) => m.KitchenPage),
  },
  {
    path: 'kitchen/recipes',
    canMatch: [requireAccess('app:kitchen')],
    loadComponent: () =>
      import('./features/kitchen/pages/recipes-page/recipes-page').then((m) => m.RecipesPage),
  },
  {
    path: 'kitchen/ingredients',
    canMatch: [requireAccess('app:kitchen')],
    loadComponent: () =>
      import('./features/kitchen/pages/ingredients-page/ingredients-page').then(
        (m) => m.IngredientsPage,
      ),
  },
  {
    path: 'issues',
    canMatch: [requireAccess('app:issues')],
    loadComponent: () =>
      import('./features/issues/pages/issues-page/issues-page').then((m) => m.IssuesPage),
  },
  {
    path: 'platform',
    loadComponent: () =>
      import('./features/platform/pages/platform-page/platform-page').then((m) => m.PlatformPage),
  },
  { path: '**', redirectTo: '' },
];
