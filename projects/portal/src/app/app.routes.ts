import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/center/center-page').then((m) => m.CenterPage),
  },
  {
    path: 'today',
    loadComponent: () =>
      import('./features/today/pages/today-page/today-page').then((m) => m.TodayPage),
  },
  {
    path: 'platform',
    loadComponent: () =>
      import('./features/platform/pages/platform-page/platform-page').then((m) => m.PlatformPage),
  },
  {
    path: 'map',
    loadComponent: () => import('./features/map/pages/map-page/map-page').then((m) => m.MapPage),
  },
  {
    path: 'appearance',
    loadComponent: () => import('@shell/appearance/appearance-page').then((m) => m.AppearancePage),
  },
  { path: '**', redirectTo: '' },
];
