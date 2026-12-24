import { type ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { PORTAL_CONFIG, loadPortalConfig } from '@shared/infrastructure/portal-config';
import { ShellRoot } from './root/shell-root';

export function startShell(config: ApplicationConfig): void {
  loadPortalConfig()
    .then((portal) =>
      bootstrapApplication(
        ShellRoot,
        mergeApplicationConfig(config, {
          providers: [{ provide: PORTAL_CONFIG, useValue: portal }],
        }),
      ),
    )
    .catch((err) => console.error(err));
}
