# Developing homelab-ui

How the code is laid out and the conventions a change follows. The README's [Working on homelab-ui](../README.md#working-on-homelab-ui) covers how it connects, running it locally, testing and releasing.

## Project structure

```text
src/app/
├── app.ts / app.routes.ts       the shell and the routes, each lazy, guarded by requireAccess / requireAdmin
├── app.config.ts                the only place that lists the features (provideXxxFeature())
│
├── shell/                       app chrome; knows the feature contract, never a feature
│   ├── layout/                  sidebar, menu drawer, phone bar, toolbar, <router-outlet>, right panel, assistant drawer, palette
│   ├── center/                  / : the sky globe (sky.ts: projection, zoom, constellations; center-page: canvas, pointer, keys, idle tour)
│   │   └── scenes/              the 3D styles (ferrofluid, atlas, starmap, contour), loaded with three.js only when chosen
│   ├── sidebar/                 ≥ 768 px: Center, Today, Assistant, Agents, the pages by section; folds to icons with [
│   ├── command-palette/         ⌘K or /: pages, conversations, ask an assistant (COMMAND_SOURCES)
│   ├── phone-bar/, drawer/      < 768 px: the top bar, and the menu sliding from the left with the conversations
│   ├── appearance/              themes, Match my device, the Center style and the agent cast
│   ├── page-panel/              the page's settings in a right side pane
│   ├── assistant-drawer/        the assistant beside a page; its content comes from ASSISTANT_PANEL
│   ├── session-expired/         the "Your session has ended" dialog
│   ├── application/             HOMELAB_FEATURES, access (store and guards), apps, navigation, commands, theme, cast,
│   │                            Center style, layout, page chrome, feature status
│   └── domain/                  HomelabFeature, navigation sections, themes, casts, Center styles
│
├── features/                    one folder per app the UI talks to
│   ├── today/                   /today: the briefing (domain/briefing.ts), waiting plans, recent conversations
│   ├── agent/                   /assistant: conversations, plans, progress, the drawer; /agents: the live map
│   │                            (components/agent-scene, one file per cast); calls agent-<name> at /api/agents/<name>
│   ├── tasker/                  /tasker: the card canvas (Rete), /tasker/workflows, /tasker/events, /tasker/admin; tasker-service
│   ├── notifications/           notification-service's API, for Tasker's Events (no page of its own)
│   ├── kitchen/                 /kitchen, /kitchen/recipes, /kitchen/ingredients; kitchen-atelier
│   ├── issues/                  /issues: report with a screenshot, the list by status; portal-service
│   └── platform/                /platform: the links of /platform.json (PORTAL_LINKS)
│
└── shared/
    ├── domain/                  PersonPreferences
    ├── infrastructure/          OidcSession (sign-in, roles, groups), HomelabApi (token, timeouts, errors),
    │                            PortalConfig (/config.json), PreferencesApi (portal-service /v1/me/preferences)
    └── ui/                      side-pane, page-header, delete-button, scroll-lock, swarm-avatar
```

Each feature keeps `domain` (types and pure rules), `application` (signal stores), `infrastructure` (API clients on `HomelabApi`), and `components`/`pages`. A layer exists only when it holds something.

**Side panels.** `shared/ui/side-pane/` has `PaneState` (pinned, peeking, width, saved under `<key>.pinned` and `<key>.width`; `hover(true|false)` opens after 90 ms and closes 320 ms after the pointer leaves) and `<app-side-pane side="left|right" [state]>`, which draws the panel, the hover edge, the resize grip (drag, arrow keys, double-click to reset) and, on a phone, an overlay with a shade. The sidebar, the page settings and the Assistant's conversations all use it. On the phone, a page can set `PageChromeStore.titleMenu` to make the top bar's title a menu button (Assistant uses it for the assistant picker).

**Agent progress.** agent-runtime's stream has a `progress` event whose content is JSON (`kind` plan, tool or agent; `path` of the agents between the one asked and the one working; plan `steps`; tool `callId`, `name`, `state`, `detail`). `features/agent/domain/agent-progress.ts` folds them into a tree per answer (`applyProgress`, `settle` when the answer ends), kept with the message; `components/agent-progress` draws it recursively: the agent's own plan and tools, then a card per agent it delegated to.

**Delete buttons.** `shared/ui/delete-button` is the bin (or double bin with `[all]`) that turns red with a ✓ on the first tap and emits `confirmed` on the second; its host gets `delete-button-host--confirm` while it waits.

**Themes.** `scripts/themes.mjs` (`npm run themes`) holds the ten themes' tokens (six Everyday, four Storybook) and writes `src/styles/_themes.scss` and `theme-catalog.json`; it refuses any text colour below 4.5:1. Each theme sets `--surface`, `--surface-side`, `--surface-raised`, `--surface-hover`, `--text`, `--text-muted`, `--border`, `--card-border`, `--accent`, `--mono` (addresses), `--font-sans`, `--font-mono`, and per app colour (`orange`, `teal`, `indigo`, `purple`, `blue`, `green`, `rose`, `amber`, `slate`) `--hue-<name>` and `--hue-<name>-soft`. Put `class="hue-<name>"` on an element to use `--h` and `--h-soft` inside it; `.hl-cap` (coloured capitals), `.hl-list`/`.hl-list__row`, `.hl-dot` and `.hl-addr` are the shared pieces. `--row` and `--control` are 2 rem with a mouse and 2.75 rem on touch (`pointer: coarse`). Storybook themes also set skin tokens: `--page-texture`, `--card-texture`, `--card-frame`, `--side-texture`, `--side-*` colours for the sidebar and menu, `--font-display` (`.hl-display`), `--font-caps`, `--cap-*` (`.hl-cap`), `--flourish` (`.hl-flourish`, the ornament under titles), `--btn-*` and `--radius-card`; every theme writes them all, so a nested `data-theme` never inherits another theme's skin. The shapes tokens cannot express (cut corners, wax seal, gilt sidebar line) are in `src/styles/_skins.scss`. Fonts are bundled from `@fontsource` (Geist, Geist Mono, Atkinson Hyperlegible, Quicksand, Fraunces, Cinzel, Cinzel Decorative, IM Fell English, EB Garamond, Cormorant Garamond, Pinyon Script, Marcellus).

Global classes for tool pages live in `src/styles.scss` under `.hl-*`: `hl-page`, `hl-card`, `hl-grid`, `hl-row`, `hl-btn` (`--primary`, `--danger`, `--small`), `hl-input`, `hl-field`, `hl-tabs`/`hl-tab`, `hl-table`, `hl-badge` (`--ok`, `--warn`, `--bad`, `--muted`), `hl-pre`, `hl-error`, `hl-empty`, `hl-stat`.

## Preferences

The theme, the Center style, the cast and the assistant's settings are one `PersonPreferences` on portal-service (`GET` and `PATCH /api/portal/v1/me/preferences`). The stores apply the device's last choice at once (`preferences-cache.ts`), then the account's when it arrives, and send each change as a `PATCH` of that field only. A new preference is a field in `PersonPreferences`, in `PreferencesApi`'s field map, and a column in portal-service.

## Answer details

The agent's `final` event carries a `metadata` object. The store keeps it on the answer as it is (`domain/answer-metadata.ts` only turns every value into text and drops empty ones), and the message component shows it in two ways:

```text
 final event ─► metadata ─► answerMetadata() ─► ChatMessage.metadata
                                                  │
                    ┌─────────────────────────────┴───────────────────────┐
                    ▼                                                     ▼
   usageSummary(): "(21s · ↑ 9.9k · ↓ 642 tokens)"      metadataEntries(): every key, in the
   from elapsed_time, input_tokens, output_tokens       agent's order, labelled from its name
   (missing ones are left out)                          (shown under the arrow)
```

To show a new detail, add it to the agent's metadata: it appears under the arrow with a label made from its key (`cache_hit_ratio` → "Cache hit ratio"), with no change here. Only a field that should join the one-line summary needs code, in `usageSummary()`.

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

- **The feature registration** (`features/<name>/<name>.feature.ts`):

  ```ts
  export function provideNotesFeature(): Provider[] {
    return [
      provideHomelabFeature(() => ({
        id: 'notes',
        hue: 'teal',
        access: 'app:notes',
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

  `category` gives the section: `Automation` → Automate, `Life` → Life, anything else → Operate. `checkHealth` (optional) makes the app count in the admins' summary on Today.

- **The route** is lazy, so a page never grows the main bundle:

  ```ts
  {
    path: 'notes',
    canMatch: [requireAccess('app:notes')],
    loadComponent: () => import('./features/notes/pages/notes-page/notes-page').then((m) => m.NotesPage),
  },
  ```

- **A right-side panel** (optional): wrap the page's settings in `<ng-template appPagePanelContent>` in its own template and import `PagePanelContentDirective`; the shell shows the panel and its phone toggle. Without it the page has no right panel.
- **Check it:** `HOMELAB_URL=https://homelab.<tailnet> make start`, then the page shows in the sidebar, on Center and in ⌘K, and its route opens it.

## The assistant drawer

The agent feature registers the drawer's content with `provideAssistantPanel({ load, hiddenOn })` in `agent.feature.ts`; the shell loads it the first time the drawer opens. The drawer shows `features/agent/components/assistant`, on the same root `AgentStore` as the Assistant page, so both show one conversation. `hiddenOn` lists the pages without it (`/`, `/today`, `/assistant`, `/agents`, `/appearance`).

## Path aliases

`@shell/*`, `@features/*` and `@shared/*` (see `tsconfig.json`) resolve to `src/app/shell`, `src/app/features` and `src/app/shared`. Use them across boundaries, and relative imports within one feature.
