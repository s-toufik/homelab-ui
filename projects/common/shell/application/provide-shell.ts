import {
  EnvironmentProviders,
  Provider,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { PreferencesStore } from '@shared/application/preferences.store';
import { OidcSession } from '@shared/infrastructure/oidc-session';
import type { ShellApp } from '../domain/shell-app';
import { provideShellApp } from './shell-app';
import { provideShellCommands } from './shell-commands';

export function provideShell(app: ShellApp): (Provider | EnvironmentProviders)[] {
  return [
    provideBrowserGlobalErrorListeners(),
    provideAppInitializer(() => {
      const session = inject(OidcSession);
      const preferences = inject(PreferencesStore);
      return session.load().then(() => (session.user() ? preferences.load() : undefined));
    }),
    provideShellApp(app),
    provideShellCommands(),
  ];
}
