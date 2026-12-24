# Developing homelab-ui

How the code is laid out and the conventions a change follows. The README's [Working on homelab-ui](../README.md#working-on-homelab-ui) covers how it connects, running it locally, testing and releasing.

## Project structure

```text
projects/
├── common/                      the library every app is built on; knows the contracts, never a feature
│   ├── shell/
│   │   ├── bootstrap.ts         startShell(appConfig): /config.json, then ShellRoot
│   │   ├── root/                ShellRoot, the <app-root> of every app
│   │   ├── layout/              sidebar, menu drawer, phone bar, <router-outlet>, right panel, palette, session dialog
│   │   ├── sidebar/             ≥ 768 px: the app's pinned pages, the sections, Homelab, Appearance; folds with [
│   │   ├── command-palette/     ⌘K or /: pages, apps, themes (COMMAND_SOURCES)
│   │   ├── phone-bar/, drawer/  < 768 px: the top bar, and the menu sliding from the left
│   │   ├── appearance/          themes, Match my device, the Center style
│   │   ├── page-panel/          the page's settings in a right side pane
│   │   ├── no-access/           the page of an app whose role a person lacks
│   │   ├── session-expired/     the "Your session has ended" dialog
│   │   ├── application/         provideShell, SHELL_APP, HOMELAB_FEATURES, APP_SOURCES, access (store and guards),
│   │   │                        apps, navigation, commands, theme, Center style, layout, page chrome
│   │   └── domain/              ShellApp, HomelabFeature, HomelabApp, navigation sections, themes, Center styles
│   ├── shared/
│   │   ├── domain/              PersonPreferences
│   │   ├── infrastructure/      OidcSession (sign-in at the app's base, roles, groups), HomelabApi, PortalConfig,
│   │   │                        PreferencesApi (portal-service /v1/me/preferences)
│   │   └── ui/                  side-pane, page-header, delete-button, scroll-lock
│   └── styles/                  styles.scss (.hl-*), _themes.scss, _skins.scss
│
├── portal/src/app/              ShellApp PORTAL (Center, Today pinned)
│   └── features/
│       ├── center/              / : the sky globe (sky.ts: projection, zoom, constellations; center-page: canvas,
│       │   └── scenes/              pointer, keys, idle tour) and the 3D styles, loaded with three.js only when chosen
│       ├── today/               /today: the greeting and the apps
│       ├── platform/            /platform: the cards of /platform.json (PORTAL_LINKS); its Apps group as APP_SOURCES
│       └── map/                 /map: the services of /map.json (PORTAL_MAP), their columns and calls
├── tasker/src/app/              ShellApp TASKER (Editor, Workflows, Events, Admin pinned), base /tasker/
│   └── features/
│       ├── tasker/              the card canvas (Rete), workflows, events, admin; tasker-service
│       └── notifications/       notification-service's API, for Events
└── kitchen/src/app/             ShellApp KITCHEN (Atelier, Recipes, Ingredients pinned), base /kitchen/
    └── features/kitchen/        recipes and the ingredient catalog; kitchen-atelier
```

Each feature keeps `domain` (types and pure rules), `application` (signal stores), `infrastructure` (API clients on `HomelabApi`), and `components`/`pages`. A layer exists only when it holds something.

**Side panels.** `shared/ui/side-pane/` has `PaneState` (pinned, peeking, width, saved under `<key>.pinned` and `<key>.width`; `hover(true|false)` opens after 90 ms and closes 320 ms after the pointer leaves) and `<app-side-pane side="left|right" [state]>`, which draws the panel, the hover edge, the resize grip (drag, arrow keys, double-click to reset) and, on a phone, an overlay with a shade. The sidebar and the page settings use it. On the phone, a page can set `PageChromeStore.titleMenu` to make the top bar's title a menu button.

**Delete buttons.** `shared/ui/delete-button` is the bin (or double bin with `[all]`) that turns red with a ✓ on the first tap and emits `confirmed` on the second; its host gets `delete-button-host--confirm` while it waits.

**Themes.** `scripts/themes.mjs` (`npm run themes`) holds the ten themes' tokens (six Everyday, four Storybook) and writes `projects/common/styles/_themes.scss` and `theme-catalog.json`; it refuses any text colour below 4.5:1. Each theme sets `--surface`, `--surface-side`, `--surface-raised`, `--surface-hover`, `--text`, `--text-muted`, `--border`, `--card-border`, `--accent`, `--mono` (addresses), `--font-sans`, `--font-mono`, and per app colour (`orange`, `teal`, `indigo`, `purple`, `blue`, `green`, `rose`, `amber`, `slate`) `--hue-<name>` and `--hue-<name>-soft`. Put `class="hue-<name>"` on an element to use `--h` and `--h-soft` inside it; `.hl-cap` (coloured capitals), `.hl-list`/`.hl-list__row`, `.hl-dot` and `.hl-addr` are the shared pieces. `--row` and `--control` are 2 rem with a mouse and 2.75 rem on touch (`pointer: coarse`). Storybook themes also set skin tokens: `--page-texture`, `--card-texture`, `--card-frame`, `--side-texture`, `--side-*` colours for the sidebar and menu, `--font-display` (`.hl-display`), `--font-caps`, `--cap-*` (`.hl-cap`), `--flourish` (`.hl-flourish`, the ornament under titles), `--btn-*` and `--radius-card`; every theme writes them all, so a nested `data-theme` never inherits another theme's skin. The shapes tokens cannot express (cut corners, wax seal, gilt sidebar line) are in `projects/common/styles/_skins.scss`. Fonts are bundled from `@fontsource` (Geist, Geist Mono, Atkinson Hyperlegible, Quicksand, Fraunces, Cinzel, Cinzel Decorative, IM Fell English, EB Garamond, Cormorant Garamond, Pinyon Script, Marcellus).

Global classes for tool pages live in `projects/common/styles/styles.scss` under `.hl-*`: `hl-page`, `hl-card`, `hl-grid`, `hl-row`, `hl-btn` (`--primary`, `--danger`, `--small`), `hl-input`, `hl-field`, `hl-tabs`/`hl-tab`, `hl-table`, `hl-badge` (`--ok`, `--warn`, `--bad`, `--muted`), `hl-pre`, `hl-error`, `hl-empty`, `hl-stat`.

## Preferences

The theme and the Center style are one `PersonPreferences` on portal-service (`GET` and `PATCH /api/portal/v1/me/preferences`). The stores apply the device's last choice at once (`preferences-cache.ts`), then the account's when it arrives, in every app, and send each change as a `PATCH` of that field only. A new preference is a field in `PersonPreferences`, in `PreferencesApi`'s field map, and a column in portal-service.

## Adding a page

The README's [Add a page](../README.md#add-a-page) lists the steps. The details:

- **The page component** fills the space the shell gives it:

  ```scss
  :host {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    height: 100%;
    width: 100%;
  }
  ```

  A page wraps its content in `<div class="hl-page">` and starts with `<app-page-header>`.

- **The feature registration** (a portal page, `features/<name>/<name>.feature.ts`):

  ```ts
  export function provideNotesFeature(): Provider[] {
    return [
      provideHomelabFeature(() => ({
        id: 'notes',
        hue: 'teal',
        label: 'Notes',
        description: 'Write and share notes.',
        category: 'Life',
        color: '#0d9488',
        icon: ['M4 4h16v16H4z', 'M8 8h8M8 12h8M8 16h5'],
        entry: { kind: 'page', path: '/notes' },
      })),
    ];
  }
  ```

  `category` gives the section: `Apps` → Apps, `Observability` → Observe, `Automation` → Automate, `Life` → Life, anything else → Operate.

- **The route** is lazy, so a page never grows the main bundle:

  ```ts
  {
    path: 'notes',
    loadComponent: () => import('./features/notes/pages/notes-page/notes-page').then((m) => m.NotesPage),
  },
  ```

  In Tasker and Kitchen it goes among the children of the route behind the app's role.

- **A right-side panel** (optional): wrap the page's settings in `<ng-template appPagePanelContent>` in its own template and import `PagePanelContentDirective`; the shell shows the panel and its phone toggle. Without it the page has no right panel.
- **Check it:** `HOMELAB_URL=https://homelab.<tailnet> make start APP=<app>`, then the page shows in the sidebar (and on Center for the portal) and in ⌘K, and its route opens it.

## Path aliases

`@shell/*` and `@shared/*` (see `tsconfig.json`) resolve to `projects/common/shell` and `projects/common/shared`. Use them to reach the library, and relative imports within an app.
