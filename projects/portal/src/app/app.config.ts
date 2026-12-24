import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideShell } from '@shell/application/provide-shell';
import { provideMapFeature } from './features/map/map.feature';
import { providePlatformFeature } from './features/platform/platform.feature';
import { PORTAL } from './portal-app';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideShell(PORTAL),
    provideRouter(routes),
    providePlatformFeature(),
    provideMapFeature(),
  ],
};
