<div align="center">

<img src="public/favicon.svg" width="72" alt="Homelab logo" />

# Homelab

**The homelab's apps, assistants and tools in one place, for everyone at home, on a computer, a tablet or a phone.**

<img src="docs/screenshots/center.webp" alt="Center: the homelab as a globe of constellations, with the constellation list and zoom buttons" />

</div>

- [Using homelab-ui](#using-homelab-ui): open it, the pages, the assistant, the agents, Tasker, Kitchen, Issues, Platform, appearance, the phone.
- [Working on homelab-ui](#working-on-homelab-ui): how it is built, how it connects, run it locally, add a page, test, release.

## Using homelab-ui

### Open it

On a device on the tailnet, open `https://homelab.<tailnet>/` and sign in with your Keycloak account.

- **Accounts** are made by an admin on the server with homelab-infra's `make user-add`; the first password is temporary and Keycloak asks for a new one.
- **Pages** are Keycloak realm roles: `agent:<name>` for an assistant, `app:tasker`, `app:kitchen`, `app:issues`. The `homelab-users` group gives Tasker, Kitchen, Issues and the supervisor; the `homelab-admins` group gives everything. A person sees only the pages their roles allow.
- **Your account** (password, two-factor codes, sessions) is Keycloak's account console: **Account** in the menu at the bottom of the sidebar, or the link on Platform.
- **Sign out** is in the same menu; it ends the Keycloak session too.

### The pages

| Page           | Who                             | What it does                                                                                                              |
| -------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Center**     | Everyone                        | The first page: every page you may open, grouped by scope, as a sky of constellations or one of four 3D scenes            |
| **Today**      | Everyone                        | The day at a glance: plans waiting for you, your latest conversations, and for admins whether the apps answer             |
| **Assistant**  | Whoever was given an assistant  | Conversations with the homelab's assistants: Kitchen, Travel, Observation, Analysis, Coding, Security, and the supervisor |
| **Agents**     | Whoever was given an assistant  | A live map: the supervisor in the middle, each agent as an animated scene, lines while the supervisor asks one            |
| **Tasker**     | `app:tasker`                    | Workflows as cards on a canvas, run on the server; their runs and notifications; an admin view of every owner's work      |
| **Kitchen**    | `app:kitchen`                   | Recipes with live per-portion nutrition, versioned saves, and the ingredient catalog                                      |
| **Issues**     | `app:issues`                    | Report something that looks or behaves wrong, with a screenshot; see what was reported                                    |
| **Platform**   | Everyone; admins see more links | Links to each platform UI at its own address: Argo CD, Grafana, OpenBao, Keycloak                                         |
| **Appearance** | Everyone                        | Theme, Center style and agent cast, saved on your account                                                                 |

### Center

The homelab opens on **Center** (`/`): a globe of the night sky where each page is a star and each scope a constellation, drawn like an observatory's sky with the Milky Way, stars coloured by temperature and faint constellation lines. Each theme tints the night.

| Constellation                       | Stars                                                                |
| ----------------------------------- | -------------------------------------------------------------------- |
| **Assistant**                       | Assistant, Agents, and each assistant you may use                    |
| **Operate**, **Automate**, **Life** | Your pages, as in the sidebar (Platform and Issues, Tasker, Kitchen) |
| **Home**                            | Today and Appearance                                                 |

| Do                                        | To                                                         |
| ----------------------------------------- | ---------------------------------------------------------- |
| Drag                                      | Turn the globe; it keeps spinning a little when you let go |
| Scroll, pinch, **+** / **−**              | Zoom on the pointer; names appear as you get closer        |
| Shift-drag or right-drag                  | Move the globe                                             |
| Click a constellation's name on the right | Fly to it                                                  |
| Click a star                              | Fly to it and see what it is, with **Open**                |
| Double-click a star                       | Open the page                                              |
| Arrow keys, **+**, **−**, **0**           | Turn, zoom, back to the whole sky                          |

The globe turns slowly when you leave it, and the Assistant's star pulses while a plan waits for you. Screen readers get the same pages as a list.

**Appearance › Center** offers four 3D scenes besides **Sky**, dark whatever the theme, with the same scopes and pages:

| Style          | What you see                                                                                                    |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| **Ferrofluid** | A globe of black magnetic liquid; bring a scope forward and the liquid rises in spikes there, one per page      |
| **Atlas**      | The Earth at night with a glass tower per scope and a floor per page                                            |
| **Starmap**    | A film-style star chart: a planet per scope, its pages as moons, routes from the Assistant to every other scope |
| **Contour**    | A map in glowing contour lines with a mountain per scope and a survey marker per page                           |

Drag turns a scene, scroll or pinch zooms, a click on a scope brings it forward and a click on a page shows it with **Open**; **Esc** puts them down. Left alone, a scene tours the scopes. With reduced motion set on the device the scenes stay still, and a device that cannot draw 3D gets the sky.

<table>
  <tr>
    <td><img src="docs/screenshots/center-star.webp" alt="Center zoomed on the Assistant constellation, with the Assistant star's card and Open" /></td>
    <td><img src="docs/screenshots/phone-center.webp" width="260" alt="Center on a phone: the globe with the constellations to fly to along the bottom" /></td>
  </tr>
</table>

### Today

**Today** (`/today`) opens with the date, a greeting and a summary, for example _"Kitchen has a plan waiting for you."_; admins also read whether every app answers. Below it:

- **Waiting for you**: plans to approve, each with a button to open it;
- **Pick up where you left off**: your latest conversations.

### Finding your way

- **Computer and iPad:** a sidebar with Search, Center, Today, Assistant, Agents, your pages by section (Operate, Automate, Life; each folds), then Appearance and your account's menu. **[** folds it to icons; folded, it opens over the page while the pointer is on it.
- **Side panels** (the sidebar, Assistant's conversations, a page's settings) appear while you hover their button or edge, stay when you click, and go away at the next click. Drag a panel's inner edge to resize it; double-click resets it.
- **Phone:** a slim top bar with the menu, the page's title and one action. The menu slides in from the left, or swipe right from the edge: search, a new conversation, the pages, then every conversation by day.
- **⌘K** (or **/**) finds any page or conversation, or asks an assistant directly: type _"what's for dinner"_ and pick **Ask Kitchen**.

| Shortcut      | Does                              |
| ------------- | --------------------------------- |
| **⌘K** or `/` | Search or ask                     |
| `[`           | Keep the sidebar open, or fold it |
| `n`           | New conversation, on Assistant    |
| **Esc**       | Close the palette or a panel      |

Opening the address of a page you were not given brings you back to Today, and its API refuses the call (`403`).

<img src="docs/screenshots/command-palette.webp" alt="The ⌘K palette with 'what's for dinner' typed and the choices Ask Assistant, Ask Kitchen, Ask Travel and Ask Observation" />

### Assistant

Ask in plain words: _"Plan five dinners with what's in the fridge"_, _"Why did the toolbox restart?"_, _"Which tables are the largest?"_.

- **Conversations** are listed by day (Today, This week, Earlier). Each is with one assistant, picked with **+ New**. They are kept on the server, per account, so they follow you from one device to another, and are forgotten a week after their last message.
- **Delete:** the bin next to a conversation deletes it, the double bin at the top deletes them all. The first tap turns the button red with a ✓; tap again to confirm. The assistant forgets it too.
- **Watch the work:** while an assistant works, its answer shows its plan, each step done ✓, current or still to come ○, with the tool each step uses, and every tool call. When the supervisor hands work to other agents, each one gets its own card with its plan and tool calls, several at once when they work in parallel; open a card for its task and calls in full.
- **Plans:** when a request needs real work (reading files, querying data), the assistant first proposes a plan, with **Approve and run**, **Change it** and **Dismiss**; nothing runs until you approve. A waiting plan also shows on Today and in the sidebar's count.
- **Answer details:** under each answer, the time it took and the tokens used, for example _(21s · ↑ 9.9k · ↓ 642 tokens)_; open them for the model, the tools and the steps.
- **Settings** (admins): the model, **Auto-approve plans**, and the steps whose model the server fixes. They are saved on your account.
- **Beside a page:** on Tasker, Kitchen, Issues and Platform, the assistant button at the bottom right opens it in a panel next to the page. **Esc** closes it.
- **On a phone** the assistant's name is the title: tap it to pick another assistant. Suggestions sit above the message box, which stays at the bottom of the screen.

<img src="docs/screenshots/assistant-progress.webp" alt="The Assistant answering: its plan on top, then two agents working side by side, each with its plan steps and its tool calls" />

<img src="docs/screenshots/assistant.webp" alt="Assistant: the conversations by day, and Kitchen's plan of three steps with Approve and run, Change it and Dismiss" />

<table>
  <tr>
    <td><img src="docs/screenshots/assistant-answer.webp" alt="An answer with the time it took and the tokens used" /></td>
    <td><img src="docs/screenshots/agent-details.webp" alt="An agent's details window: its task in full, its plan steps and its tool calls" /></td>
  </tr>
</table>

### Agents

**Agents** (`/agents`) is a live map: the supervisor in the middle, the other assistants around it, each a character in a small animated scene that rests, works or shows trouble. While the supervisor waits on a task it handed to an agent, the line between them lights up and flows (_"asking Kitchen…"_). Click an agent for what it is doing, **Ask**, and its last conversation.

The map reads each agent's `/v1/activity` every 5 seconds: the turns it is running and the tasks it waits on, whoever asked.

| Agent           | Character          | Working                                                  |
| --------------- | ------------------ | -------------------------------------------------------- |
| **Assistant**   | The Maestro        | Conducts on a stage, task cards flying out to the sides  |
| **Kitchen**     | Chef Basile        | Stirs the pot, steam and bubbles                         |
| **Travel**      | Pip the Navigator  | Map flapping, compass spinning, a paper plane overhead   |
| **Observation** | The Night Owl      | Head turning, telescope sweeping, the log scroll unrolls |
| **Analysis**    | Professor Tortoise | Draws the bars and the trend line on the chalkboard      |
| **Coding**      | The Hacker Cat     | Types in bursts, code scrolling, tail flicking           |
| **Security**    | The Gate Bulldog   | Sniffs each letter and stamps it, the gate lamp green    |

That is the **Homelab** cast; Appearance offers ten more (see [Agent casts](#agent-casts)).

<img src="docs/screenshots/agents.webp" alt="The Agents map in pixel art: the Maestro conducting in the middle, Chef Basile stirring, the Night Owl asked by the Assistant, the others resting around it" />

### Tasker

- **Canvas** (`/tasker`): drag cards from the palette and join them. The palette and each card's settings come from tasker-service's card catalog (Trigger, HTTP request, Python code, Transform, Condition, Delay, Agent, Notification, Output, and any kind the server adds). **Run** runs the saved workflow, or the canvas as a draft when it has unsaved changes, and follows the run until it ends. A trigger's schedule runs the workflow on the server.
- **Workflows** (`/tasker/workflows`): your saved workflows.
- **Events** (`/tasker/events`): your runs and the notifications they sent, with their status.
- **Admin** (`/tasker/admin`, admins): every owner's workflows and runs.

Unsaved canvases stay in the browser, per account, until you save them.

### Kitchen

- **Recipe** (`/kitchen`): ingredients with live per-portion macros, method steps, tasting notes, and versioned saves: a title and one ingredient are enough, and **Save** reads **Saved** while nothing changed. Older versions stay in the history.
- **Recipes** (`/kitchen/recipes`): every recipe by course; the bin deletes a recipe with all its versions.
- **Ingredients** (`/kitchen/ingredients`): the CIQUAL catalog, your own ingredients and store products (Open Food Facts), with their nutrition per 100 g.

<img src="docs/screenshots/kitchen.webp" alt="Kitchen: a recipe card with live per-portion macros, ingredients with catalog macros, and tagged method steps" />

### Issues

Describe what went wrong (a title and what you were doing), add a screenshot if it helps (it is resized before it is sent), and **Report**. The page and the browser go with it. The list below shows the issues by status, with their screenshots: your own, or every issue for an admin, who also marks them fixed or won't fix.

### Platform

Links to each platform UI at its own address, grouped (Delivery, Observability, Secrets, Identity), each opening in a new tab and signed in with the same Keycloak account. Admin-only links show only to admins. The list comes from homelab-infra (`PORTAL_LINKS`).

### Appearance

Ten themes, or **Match my device**, which uses Light by day and Navy at night. The choice, like the Center style, the cast and the assistant's settings, is saved on your account (portal-service), so it is the same on every device.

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

<table>
  <tr>
    <td><img src="docs/screenshots/appearance.webp" alt="Appearance: a preview, Match my device, and the Everyday themes" /></td>
    <td><img src="docs/screenshots/appearance-cast.webp" alt="Appearance › Agents in the Blossom theme: the pocket monsters at work, and the list of casts" /></td>
  </tr>
</table>

#### Agent casts

**Appearance › Agents** chooses who plays the agents, apart from the theme. **Match my theme** (the default) gives the storybook themes their own cast and the others the Homelab one.

| Cast                                                      | Look                                                                            |
| --------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **Homelab**                                               | Pixel-art animals and a maestro, the table above                                |
| **Wizarding**, **Dragon Rider**, **Demigod**, **Regency** | Pixel-art figures matching their storybook theme                                |
| **Pocket monsters**, **Digital monsters**, **Machines**   | Original pixel-art creatures and robots                                         |
| **Neural**, **Sylvan**, **Deepforge**                     | Smooth vector scenes, drawn at the screen's resolution up to 30 frames a second |

**Your own sprites:** put one PNG per agent in `public/sprites/`, named after the agent (`supervisor.png`, `kitchen.png`, `travel.png`, `observation.png`, `analysis.png`, `coding.png`, `security.png`), then release homelab-ui. Each image has four rows, top to bottom: resting, working, waiting, in trouble. A row holds as many frames as you like, each 1.5 times as wide as the row is tall, played at 8 frames a second. An agent without an image keeps its Homelab scene.

<table>
  <tr>
    <td><img src="docs/screenshots/agents-wizarding.webp" alt="The Agents map in the Wizarding theme and cast" /></td>
    <td><img src="docs/screenshots/agents-dragon.webp" alt="The Agents map in the Dragon Rider theme and cast" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/agents-pocket.webp" alt="The Regency theme with the pocket monsters" /></td>
    <td><img src="docs/screenshots/agents-digital.webp" alt="The Navy theme with the digital monsters on their LCD screens" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/agents-machines.webp" alt="The Forest theme with the machines" /></td>
    <td><img src="docs/screenshots/agents-neural.webp" alt="The Navy theme with the Neural cast" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/agents-sylvan.webp" alt="The Forest theme with the Sylvan elves" /></td>
    <td><img src="docs/screenshots/agents-deepforge.webp" alt="The Dragon Rider theme with the Deepforge dwarfs" /></td>
  </tr>
</table>

### On a phone or tablet

Open the homelab in Safari, then **Share › Add to Home Screen**. It opens full screen with its own icon and respects the notch and the home indicator. The top bar and the message box stay in place while the page scrolls.

<table>
  <tr>
    <td><img src="docs/screenshots/phone-assistant.webp" width="200" alt="Kitchen's plan on a phone, with Approve and run" /></td>
    <td><img src="docs/screenshots/phone-assistant-new.webp" width="200" alt="A new conversation on a phone: Kitchen as the title, suggestions above the message box" /></td>
    <td><img src="docs/screenshots/phone-picker.webp" width="200" alt="The assistant picker on a phone" /></td>
    <td><img src="docs/screenshots/phone-agents.webp" width="200" alt="The Agents map on a phone" /></td>
  </tr>
</table>

The screenshots show sample data.

## Working on homelab-ui

### How it is built

Angular 21 (standalone components, signals, zoneless), feature-first and layered: each page under `features/` owns its `domain` (types and rules), `application` (stores), `infrastructure` (API clients) and `components`/`pages`, and never reaches into another feature. The app chrome (sidebar, phone bar, menu, ⌘K, side panels, access, themes, Center) lives in `shell/`, which knows the feature contract and never a feature. What several features use lives in `shared/`.

```text
 app.config.ts ── provideXxxFeature() ──► HOMELAB_FEATURES ──► shell: sidebar, Center, ⌘K, access
                                                               │
 features/<name>/                                               │  a feature hands over: id, label,
   domain ◄── application ◄── pages, components                 │  category, hue, icon, access role,
                  │                                             │  entry path, health check
                  └── infrastructure ── HomelabApi ──► /api/<app>/… with the Keycloak token
```

### How it connects

The UI is a static page served by nginx behind the portal's Ingress. The browser talks to one HTTPS address; the Ingress sends each path to its app, and every app checks the Keycloak token itself.

```text
 Browser ── https://homelab.<tailnet> ──► Ingress (Tailscale) ──┬─► /                      homelab-ui (nginx)
    │                                                            ├─► /api/portal/…          portal-service: preferences, issues
    │   sign-in: authorization code + PKCE                       ├─► /api/agents/<name>/…   agent-<name>: chat, conversations, activity
    └──────────────────────────────► Keycloak                    ├─► /api/tasker/…          tasker-service
                                                                 ├─► /api/notifications/…   notification-service
                                                                 ├─► /api/kitchen/…         kitchen-atelier
                                                                 └─► /api/toolbox/…         agent-toolbox
```

- `OidcSession` (`shared/infrastructure/oidc-session.ts`) signs in by the authorization code flow with PKCE and keeps the sign-in in the tab's session storage. At start-up a valid sign-in is used, an expired one renewed with its refresh token, and otherwise the browser goes to Keycloak, which sends it straight back while its session lasts. It never uses a hidden iframe: the portal's Content-Security-Policy forbids framing Keycloak. When a renewal fails, a "Your session has ended" dialog starts a new sign-in on a click.
- `HomelabApi` (`shared/infrastructure/homelab-api.ts`) sends every call with `Authorization: Bearer <token>`, a timeout and readable errors.
- Pages and their APIs check the same role: the route's `canMatch: [requireAccess('<role>')]` hides the page, and the app answers `403` without the role. Admins are the `homelab-admins` group.

### Runtime configuration

The image reads its settings from the environment when it starts; nginx serves them as files.

| Variable         | Served as                 | What                                                            |
| ---------------- | ------------------------- | --------------------------------------------------------------- |
| `OIDC_ISSUER`    | `/config.json` `issuer`   | the Keycloak realm, `https://keycloak.<tailnet>/realms/homelab` |
| `OIDC_CLIENT_ID` | `/config.json` `clientId` | the public Keycloak client, `portal`                            |
| `PORTAL_LINKS`   | `/platform.json`          | the Platform page's links, a JSON list (default `[]`)           |

Each `PORTAL_LINKS` entry has a `label`, an `https` `url`, a `group`, and optionally a `description` and `adminOnly: true`. nginx returns the value as written, so it must not contain `'`, `$` or `\`. homelab-infra sets it in its apps registry.

### Run it locally

1. Install:

   ```bash
   make install
   ```

   ```bash
   npm install
   ```

2. Serve it on `http://localhost:4200` against the deployed homelab: `/api`, `/config.json` and `/platform.json` go to `HOMELAB_URL`, and you sign in with your own account (the `portal` client accepts the origins in homelab-infra's `portal.localOrigins`).

   ```bash
   HOMELAB_URL=https://homelab.<tailnet> make start
   ```

   ```bash
   HOMELAB_URL=https://homelab.<tailnet> npm start
   ```

### Add a page

1. Make `src/app/features/<name>/` with only the layers it needs (`domain`, `application`, `infrastructure`, `pages/<name>-page`).
2. Register it in `features/<name>/<name>.feature.ts` with `provideHomelabFeature(() => ({ id, label, description, category, hue, icon, access: 'app:<name>', entry: { kind: 'page', path: '/<name>' } }))`, and list `provide<Name>Feature()` in `app.config.ts`. Its category gives its section (Operate, Automate, Life) in the sidebar and on Center.
3. Add its route in `app.routes.ts`, lazy, with `canMatch: [requireAccess('app:<name>')]`.
4. Call its API through `HomelabApi` at `/api/<name>/…`.
5. In homelab-infra, the app's entry in the apps registry (`gitops/values.yaml`) gives it its path and role, and the role goes to the Keycloak groups that should have it (`userRoles` for everyone).

`docs/development.md` has the details: the project structure, side panels, agent progress, answer details, themes, the assistant drawer and path aliases.

### Test

```bash
make check
```

```bash
npm run format:check && npm run lint && npm run typecheck && npm run test:ci
```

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
