import { bootstrapApplication } from '@angular/platform-browser';
import { mergeApplicationConfig } from '@angular/core';
import { PORTAL_CONFIG, loadPortalConfig } from '@shared/infrastructure/portal-config';
import { appConfig } from './app/app.config';
import { App } from './app/app';

loadPortalConfig()
  .then((config) =>
    bootstrapApplication(
      App,
      mergeApplicationConfig(appConfig, {
        providers: [{ provide: PORTAL_CONFIG, useValue: config }],
      }),
    ),
  )
  .catch((err) => console.error(err));
