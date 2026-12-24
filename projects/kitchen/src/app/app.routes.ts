import { Routes } from '@angular/router';
import { requireAccess } from '@shell/application/access.guard';

export const KITCHEN_ACCESS = 'app:kitchen';

export const routes: Routes = [
  {
    path: 'appearance',
    loadComponent: () => import('@shell/appearance/appearance-page').then((m) => m.AppearancePage),
  },
  {
    path: '',
    canMatch: [requireAccess(KITCHEN_ACCESS)],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/kitchen/pages/kitchen-page/kitchen-page').then((m) => m.KitchenPage),
      },
      {
        path: 'recipes',
        loadComponent: () =>
          import('./features/kitchen/pages/recipes-page/recipes-page').then((m) => m.RecipesPage),
      },
      {
        path: 'ingredients',
        loadComponent: () =>
          import('./features/kitchen/pages/ingredients-page/ingredients-page').then(
            (m) => m.IngredientsPage,
          ),
      },
      { path: '**', redirectTo: '' },
    ],
  },
  {
    path: '**',
    data: { access: KITCHEN_ACCESS },
    loadComponent: () => import('@shell/no-access/no-access').then((m) => m.NoAccess),
  },
];
