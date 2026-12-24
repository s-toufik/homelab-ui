import { Provider, inject } from '@angular/core';
import { Router } from '@angular/router';
import { THEMES } from '../domain/theme-preferences';
import { AccessStore } from './access.store';
import { AppsStore } from './apps.store';
import { matches, provideCommandSource, type Command } from './commands';
import { SHELL_APP } from './shell-app';
import { ThemeStore } from './theme.store';

export function provideShellCommands(): Provider {
  return provideCommandSource(() => {
    const router = inject(Router);
    const app = inject(SHELL_APP);
    const access = inject(AccessStore);
    const apps = inject(AppsStore);
    const theme = inject(ThemeStore);
    const go = (id: string, label: string, path: string, keywords = ''): Command => ({
      id: `go-${id}`,
      group: 'Go to',
      label,
      hint: 'page',
      keywords,
      run: () => void router.navigateByUrl(path),
    });
    return {
      commands(query: string): Command[] {
        const pages: Command[] = [
          ...app.pinned
            .filter((page) => !page.adminOnly || access.isAdmin())
            .map((page) => go(page.id, page.label, page.path, page.keywords)),
          ...apps.pages().map((page) => go(page.id, page.label, page.path, page.tagline)),
          ...apps.links().map((link) => ({
            id: `open-${link.id}`,
            group: 'Go to' as const,
            label: link.label,
            hint: 'app',
            keywords: link.tagline,
            run: () =>
              link.newTab
                ? globalThis.open(link.path, '_blank', 'noopener')
                : globalThis.location.assign(link.path),
          })),
          go('appearance', 'Appearance', '/appearance', 'theme dark light'),
        ];
        const themes: Command[] = THEMES.map((option) => ({
          id: `theme-${option.id}`,
          group: 'Do',
          label: `Use the ${option.name} theme`,
          keywords: 'theme appearance dark light',
          run: () => theme.choose(option.id),
        }));
        if (!query) return pages.slice(0, 5);
        return [...pages, ...themes].filter((command) =>
          matches(query, command.label, command.keywords),
        );
      },
    };
  });
}
