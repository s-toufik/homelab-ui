import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { PreferencesStore } from '@shared/application/preferences.store';
import { OidcSession } from '@shared/infrastructure/oidc-session';
import { provideShellCommands } from '@shell/application/shell-commands';

import { provideAgentFeature } from '@features/agent/agent.feature';
import { provideIssuesFeature } from '@features/issues/issues.feature';
import { provideKitchenFeature } from '@features/kitchen/kitchen.feature';
import { providePlatformFeature } from '@features/platform/platform.feature';
import { provideTaskerFeature } from '@features/tasker/tasker.feature';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAppInitializer(() => {
      const session = inject(OidcSession);
      const preferences = inject(PreferencesStore);
      return session.load().then(() => (session.user() ? preferences.load() : undefined));
    }),
    provideRouter(routes),
    provideShellCommands(),
    provideAgentFeature(),
    provideTaskerFeature(),
    provideKitchenFeature(),
    provideIssuesFeature(),
    providePlatformFeature(),
  ],
};
