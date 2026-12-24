import { InjectionToken, Provider } from '@angular/core';
import { PORTAL_APP, type ShellApp } from '../domain/shell-app';

export const SHELL_APP = new InjectionToken<ShellApp>('SHELL_APP', { factory: () => PORTAL_APP });

export function provideShellApp(app: ShellApp): Provider {
  return { provide: SHELL_APP, useValue: app };
}
