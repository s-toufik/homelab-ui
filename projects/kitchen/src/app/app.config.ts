import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideShell } from '@shell/application/provide-shell';
import { KITCHEN } from './kitchen-app';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [provideShell(KITCHEN), provideRouter(routes)],
};
