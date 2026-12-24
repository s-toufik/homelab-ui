import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideShell } from '@shell/application/provide-shell';
import { provideTaskerFeature } from './features/tasker/tasker.feature';
import { TASKER } from './tasker-app';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [provideShell(TASKER), provideRouter(routes), provideTaskerFeature()],
};
