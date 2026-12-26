<div align="center">

<img src="public/favicon.svg" width="72" alt="Homelab logo" />

# Homelab

**The homelab's apps and tools in one place, for everyone at home, on a computer, a tablet or a phone.**

<img src="docs/screenshots/center.webp" alt="Center: the homelab as a globe of constellations, with the constellation list and zoom buttons" />

</div>

- [Using homelab-ui](#using-homelab-ui): open it, the portal and its pages, Tasker, Kitchen, the chat, appearance, the phone.
- [Working on homelab-ui](#working-on-homelab-ui): how it is built, how it connects, run it locally, add a page or an app, test, release.

## Using homelab-ui

### Open it

On a device on the tailnet, open `https://homelab.<tailnet>/` and sign in with your Keycloak account.

- **Accounts** are made by an admin on the server with homelab-infra's `make user-add`; the first password is temporary and Keycloak asks for a new one.
- **Access** comes from Keycloak realm roles: `app:tasker` opens Tasker, `app:kitchen` opens Kitchen. The `homelab-users` group gives both; the `homelab-admins` group gives everything.
- **Your account** (password, two-factor codes, sessions) is Keycloak's account console: **Account** in the menu at the bottom of the sidebar, or its card on Platform.
- **Sign out** is in the same menu; it ends the Keycloak session too.

### Three apps, one sign-in

homelab-ui is three apps on the same address, sharing the sign-in, the look and your appearance settings:

| App         | Address                      | What it does                                                              |
| ----------- | ---------------------------- | ------------------------------------------------------------------------- |
| **Portal**  | `https://homelab.<tailnet>/` | Center, Today, Platform, Map and Appearance: the way into everything else |
| **Tasker**  | `/tasker/`                   | Workflows as cards on a canvas, run on the server                         |
| **Kitchen** | `/kitchen/`                  | Recipes with live per-portion nutrition and the ingredient catalog        |

Each app's sidebar has its own pages and **Homelab** to go back to the portal. The portal lists the apps open to you under **Apps** in its sidebar, on Today, on Center and on Platform; the chat with the homelab's agents is one of them (Open WebUI, at its own address).

### The portal's pages

| Page           | Who                             | What it does                                                                                |
| -------------- | ------------------------------- | ------------------------------------------------------------------------------------------- |
| **Center**     | Everyone                        | The first page: every page and app you may open, grouped by scope, as a sky or a 3D scene   |
| **Today**      | Everyone                        | The date, a greeting, and your apps one click away                                          |
| **Platform**   | Everyone; admins see more cards | Every homelab UI at its own address, grouped, with a filter and each one's issues on GitHub |
| **Map**        | Everyone                        | Every service, collector, database and outside service, and how they connect                |
| **Appearance** | Everyone                        | Theme and Center style, saved on your account                                               |

### Center

The portal opens on **Center** (`/`): a globe of the night sky where each page or app is a star and each scope a constellation, drawn like an observatory's sky with the Milky Way, stars coloured by temperature and faint constellation lines. Each theme tints the night.

| Constellation | Stars                                       |
| ------------- | ------------------------------------------- |
| **Apps**      | The apps open to you: Chat, Tasker, Kitchen |
| **Operate**   | Platform and Map                            |
| **Home**      | Today and Appearance                        |

| Do                                        | To                                                         |
| ----------------------------------------- | ---------------------------------------------------------- |
| Drag                                      | Turn the globe; it keeps spinning a little when you let go |
| Scroll, pinch, **+** / **−**              | Zoom on the pointer; names appear as you get closer        |
| Shift-drag or right-drag                  | Move the globe                                             |
| Click a constellation's name on the right | Fly to it                                                  |
| Click a star                              | Fly to it and see what it is, with **Open**                |
| Double-click a star                       | Open the page or the app                                   |
| Arrow keys, **+**, **−**, **0**           | Turn, zoom, back to the whole sky                          |

The globe turns slowly when you leave it. Screen readers get the same pages as a list.

**Appearance › Center** offers 3D scenes besides **Sky**, dark whatever the theme, with the same scopes and pages:

| Style          | What you see                                                                                               |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| **Ferrofluid** | A globe of black magnetic liquid; bring a scope forward and the liquid rises in spikes there, one per page |
| **Atlas**      | The Earth at night with a glass tower per scope and a floor per page                                       |
| **Starmap**    | A film-style star chart: a planet per scope, its pages as moons                                            |
| **Contour**    | A map in glowing contour lines with a mountain per scope and a survey marker per page                      |

Drag turns a scene, scroll or pinch zooms, a click on a scope brings it forward and a click on a page shows it with **Open**; **Esc** puts them down. Left alone, a scene tours the scopes. With reduced motion set on the device the scenes stay still, and a device that cannot draw 3D gets the sky.

<img src="docs/screenshots/phone-center.webp" width="260" alt="Center on a phone: the globe with the constellations to fly to along the bottom" />

### Platform

Every homelab UI as a card, in groups (Apps, Delivery, Observability, Secrets, Identity, …), each signed in with the same Keycloak account:

- **Open** goes to it: in this tab for an app on the portal's address, in a new tab for another address.
- **Issues** opens the GitHub issues of the repository behind it: report a problem or an idea there.
- **Admins** marks a card only admins see.
- **Filter the UIs** keeps the cards whose name, description, group or address hold every word; the group buttons show one group.

The cards come from homelab-infra (`PORTAL_LINKS`).

### Map

***Map** (`/map`) draws every service, collector, database and outside service of the homelab, and an arrow for each way they connect.

```text
 UIs · Apps · Agents · Gateways and tools · Data · Platform · Outside      ◄── one lane per kind
                                              ┌ PostgreSQL ─────┐
                                              │  a box per DB   │          ◄── a group frames its members
                                              └─────────────────┘
 ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─
 Observability:  collectors ──► stores ──► what they scrape or alert      ◄── a band, staged along its arrows
```

- **Arrows have kinds:** calls, data, sign-in, telemetry, secrets, delivery and runs, each with its own colour and dash. The buttons above the map show or hide each kind; calls and data show at first.
- **Pick a box** (or press **Enter** on it): its arrows light up with their labels (the route, the topic, the database) and the panel lists its namespace, its group or members, what it calls and what calls it, and the hidden kinds it still has. Pick a neighbour to move on, **Esc** to let go.
- **Find a box:** type in the search box to dim what does not match its name, description or namespace; **Enter** picks the first match.

The map comes from homelab-infra's registry (`PORTAL_MAP`), so a new app or component appears on it once deployed.

### Tasker

- **Editor** (`/tasker/`): drag cards from the palette and join them. The palette and each card's settings come from tasker-service's card catalog (Trigger, HTTP request, Python code, Transform, Condition, Delay, Agent, Notification, Output, and any kind the server adds). **Run** runs the saved workflow, or the canvas as a draft when it has unsaved changes, and follows the run until it ends. A trigger's schedule runs the workflow on the server.
- **Workflows** (`/tasker/workflows`): your saved workflows.
- **Events** (`/tasker/events`): your runs and the notifications they sent, with their status.
- **Admin** (`/tasker/admin`, admins): every owner's workflows and runs.

Unsaved canvases stay in the browser, per account, until you save them. Without `app:tasker`, Tasker says which role opens it.

### Kitchen

- **Atelier** (`/kitchen/`): ingredients with live per-portion macros, method steps, tasting notes, and versioned saves: a title and one ingredient are enough, and **Save** reads **Saved** while nothing changed. Older versions stay in the history.
- **Recipes** (`/kitchen/recipes`): every recipe by course; the bin deletes a recipe with all its versions.
- **Ingredients** (`/kitchen/ingredients`): the CIQUAL catalog, your own ingredients and store products (Open Food Facts), with their nutrition per 100 g.

<img src="docs/screenshots/kitchen.webp" alt="Kitchen: a recipe card with live per-portion macros, ingredients with catalog macros, and tagged method steps" />

### Finding your way

- **Computer and iPad:** a sidebar with Search, the app's own pages, the portal's pages by section (Apps, Operate; each folds), then Homelab (in Tasker and Kitchen), Appearance and your account's menu. **[** folds it to icons; folded, it opens over the page while the pointer is on it.
- **Side panels** (the sidebar, a page's settings) appear while you hover their button or edge, stay when you click, and go away at the next click. Drag a panel's inner edge to resize it; double-click resets it.
- **Phone:** a slim top bar with the menu, the page's title and search. The menu slides in from the left, or swipe right from the edge.
- **⌘K** (or **/**) finds any page or app, and switches theme.

| Shortcut      | Does                              |
| ------------- | --------------------------------- |
| **⌘K** or `/` | Search                            |
| `[`           | Keep the sidebar open, or fold it |
| **Esc**       | Close the palette or a panel      |

### Appearance

Themes, or **Match my device**, which uses Light by day and Navy at night. The choice, like the Center style, is saved on your account (portal-service), so it is the same on every device and in every app.

**Everyday** themes change colours and fonts:

| Theme              | Look                          | Headings              |
| ------------------ | ----------------------------- | --------------------- |
| **Navy** (default) | Deep blue, dark               | Geist                 |
| **Light**          | White and grey                | Geist                 |
| **Contrast**       | Black on white                | Atkinson Hyperlegible |
| **Blossom**        | Soft pink, raspberry buttons  | Quicksand             |
| **Lilac**          | Lavender and violet           | Quicksand             |
| **Forest**         | Moss and cream, green buttons | Fraunces              |

**Storybook** themes change the whole appearance: textures, card frames, button shapes, the sidebar, ornaments under titles and the fonts.

| Theme            | What you see                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| **Wizarding**    | Parchment pages and cards with a double ruled frame, a leather sidebar, ink-brown Garamond text |
| **Dragon Rider** | Obsidian with a faint scale pattern and an ember glow, armour-plate cards with cut corners      |
| **Demigod**      | Marble, bronze and Aegean blue, a Greek key under titles, cards capped in bronze                |
| **Regency**      | Wedgwood blue with a small floral damask, gilt double frames, script titles                     |

Text meets the WCAG AA contrast ratio in every theme, and touch screens get larger tap targets.

<img src="docs/screenshots/appearance.webp" alt="Appearance: a preview, Match my device, and the Everyday themes" />

### On a phone or tablet

Open the homelab in Safari, then **Share › Add to Home Screen**. It opens full screen with its own icon and respects the notch and the home indicator. Tasker and Kitchen can be added the same way from their own address.

The screenshots show sample data.

## Working on homelab-ui

### How it is built

Angular 21 (standalone components, signals, zoneless) in one workspace: three applications on a shared library, built into one image.

```text
 projects/
 ├── common/      the library, used by every app
 │   ├── shell/       layout, sidebar, phone bar and menu, ⌘K, side panels, access, themes, Appearance,
 │   │                ShellApp (name, pinned pages, way back), startShell(), provideShell()
 │   ├── shared/      OidcSession, HomelabApi, PortalConfig, preferences, shared UI
 │   └── styles/      the design system (.hl-*), themes and skins
 ├── portal/      /          Center, Today, Platform, Map
 ├── tasker/      /tasker/   the Tasker feature and the notifications it reads
 └── kitchen/     /kitchen/  the Kitchen feature
```

Each app is a `ShellApp` (its name, its pinned pages, the way back to the portal), its routes and its features. A feature under `src/app/features/` owns its `domain` (types and rules), `application` (stores), `infrastructure` (API clients) and `components`/`pages`, and never reaches into another feature. The shell knows the contracts (`ShellApp`, `HOMELAB_FEATURES`, `APP_SOURCES`, `COMMAND_SOURCES`) and never a feature.

```text
 main.ts ── startShell(appConfig) ──► loads /config.json, bootstraps ShellRoot
 app.config.ts ── provideShell(ShellApp) · provideRouter(routes) · provideXxxFeature()
                                 │
          HOMELAB_FEATURES ──────┼──► sidebar sections, Center, ⌘K, phone titles
          APP_SOURCES (links) ───┘    the portal's Platform feature turns the Apps group into links
```

### How it connects

The apps are static pages served by one nginx behind the portal's Ingress. The browser talks to one HTTPS address; the Ingress sends each path to its service, and every service checks the Keycloak token itself.

```text
 Browser ── https://homelab.<tailnet> ──► Ingress (Tailscale) ──┬─► / , /tasker/ , /kitchen/   homelab-ui (nginx)
    │                                                            ├─► /api/portal/…              portal-service: preferences
    │   sign-in: authorization code + PKCE                       ├─► /api/tasker/…              tasker-service
    └──────────────────────────────► Keycloak                    ├─► /api/notifications/…       notification-service
                                                                 └─► /api/kitchen/…             kitchen-atelier
```

- `OidcSession` (`common/shared/infrastructure/oidc-session.ts`) signs in by the authorization code flow with PKCE, back at the app's own `<base href>` (`/tasker/auth/callback` for Tasker), and keeps the sign-in in the tab's session storage, which the three apps share on one address. At start-up a valid sign-in is used, an expired one renewed with its refresh token, and otherwise the browser goes to Keycloak, which sends it straight back while its session lasts. It never uses a hidden iframe: the Content-Security-Policy forbids framing Keycloak. When a renewal fails, a "Your session has ended" dialog starts a new sign-in on a click.
- `HomelabApi` (`common/shared/infrastructure/homelab-api.ts`) sends every call with `Authorization: Bearer <token>`, a timeout and readable errors.
- An app and its API check the same role: the app's routes sit behind `canMatch: [requireAccess('<role>')]`, a person without it gets the no-access page, and the API answers `403`. Admins are the `homelab-admins` group.

### Runtime configuration

The image reads its settings from the environment when it starts: `40-portal-files.sh` writes them to `/tmp/portal/`, and nginx serves those files as they are, to every app.

| Variable         | Served as                 | What                                                            |
| ---------------- | ------------------------- | --------------------------------------------------------------- |
| `OIDC_ISSUER`    | `/config.json` `issuer`   | the Keycloak realm, `https://keycloak.<tailnet>/realms/homelab` |
| `OIDC_CLIENT_ID` | `/config.json` `clientId` | the public Keycloak client, `portal`                            |
| `PORTAL_LINKS`   | `/platform.json`          | the Platform cards, a JSON list (default `[]`)                  |
| `PORTAL_MAP`     | `/map.json`               | the Map, a JSON object (default `{"nodes":[],"edges":[]}`)      |

A `PORTAL_LINKS` entry has a `label`, an `https` `url` and a `group`, and optionally a `description`, `adminOnly: true` and `issues` (an `https` address, the GitHub issues of its repository). The cards of the `Apps` group are also the apps in the portal's sidebar, Today and Center.

`PORTAL_MAP` has `nodes` and `edges`; homelab-infra builds both from its registry.

| Field                           | Means                                                                                                      |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| node `id`, `label`              | its name and what the box says                                                                             |
| node `kind`                     | its lane: `ui`, `app`, `agent`, `tool`, `data`, `platform`, `outside` or `observability` (the bottom band) |
| node `description`, `namespace` | optional: shown in the panel                                                                               |
| node `group`                    | optional: the `id` of a node of the same kind that frames it                                               |
| edge `from`, `to`               | two node ids                                                                                               |
| edge `label`                    | optional: shown on the lit arrow and in the panel                                                          |
| edge `kind`                     | optional, `call` by default: `call`, `data`, `sign-in`, `telemetry`, `secret`, `delivery` or `runs`        |

A map that names an unknown node, kind or group, or one id twice, shows its error instead of the map.

### Run it locally

1. Install:

   ```bash
   make install
   ```

   ```bash
   npm ci
   ```

2. Serve one app on `http://localhost:4200` against the deployed homelab: `/api`, `/config.json`, `/platform.json` and `/map.json` go to `HOMELAB_URL`, and you sign in with your own account (the `portal` client accepts the origins in homelab-infra's `portal.localOrigins`). Tasker and Kitchen serve under their path, `http://localhost:4200/tasker/`.

   ```bash
   HOMELAB_URL=https://homelab.<tailnet> make start APP=tasker
   ```

   ```bash
   HOMELAB_URL=https://homelab.<tailnet> npx ng serve tasker
   ```

### Add a page

1. Make `projects/<app>/src/app/features/<name>/` with only the layers it needs (`domain`, `application`, `infrastructure`, `pages/<name>-page`).
2. For a portal page, register it in `<name>.feature.ts` with `provideHomelabFeature(() => ({ id, label, description, category, hue, icon, entry: { kind: 'page', path: '/<name>' } }))` and list `provide<Name>Feature()` in the app's `app.config.ts`; its category gives its section in the sidebar and on Center. For a page of Tasker or Kitchen, add it to the app's pinned pages in `<app>-app.ts`.
3. Add its route in the app's `app.routes.ts`, lazy, behind the app's role.
4. Call its API through `HomelabApi` at `/api/<name>/…`.

### Add an app

1. Make `projects/<app>/` like `projects/kitchen/`: `src/index.html` with `<base href="/<app>/">`, `src/main.ts` calling `startShell(appConfig)`, `src/app/<app>-app.ts` (its `ShellApp`, with `portalUrl: '/'`), `app.config.ts` with `provideShell(...)` and `app.routes.ts` with its pages behind its role and the no-access page last.
2. Add it to `angular.json` like `kitchen`, to `npm run build`, and to the Dockerfile (`COPY --from=builder /app/dist/<app>/browser /usr/share/nginx/html/<app>`).
3. Give it its `location = /<app>` and `location /<app>/` blocks in `devops/docker/default.conf.template`.
4. In homelab-infra, give it a card in the `Apps` group of `PORTAL_LINKS` and its role to the Keycloak groups that should have it.

`docs/development.md` has the details: side panels, themes, preferences and path aliases.

### Test

```bash
make check
```

```bash
npm run format:check && npm run lint && npm run typecheck && npm run test:ci
```

`ng test` runs the tests of `common`, `portal`, `tasker` and `kitchen`; `npx ng test portal` runs one.

Pre-commit hooks:

```bash
make hooks
```

### Release

1. Bump `version` in `package.json`, then `npm install` to update the lock file.
2. Merge develop into main, then tag main:

   ```bash
   git fetch origin && git tag vX.Y.Z origin/main && git push origin vX.Y.Z
   ```

3. CI builds, scans and signs the image and the chart (kube-charts' app chart with `devops/helm/values.yml`) on GHCR, then starts homelab-infra's promote workflow, which deploys the version.

A `vX.Y.Z-snapshot.N` tag on develop publishes a snapshot without deploying it. `make image` builds `homelab-ui:local`.
