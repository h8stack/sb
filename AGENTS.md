# AGENTS.md

Guidance for coding agents working in this repository.

## What this project is

A local-first desktop launcher for isolated browser profiles, proxies,
automation and teams. It is **not a browser fork**. A browser engine opens the
profiles; the launcher owns the workspace around it.

The desktop product is **ScBrowser**. The engine it runs is a separate thing:

- **ShardBrowser** (Chromium 158) is the current, fully wired engine.
- **Camoufox** (Firefox/Gecko) is planned and is **not implemented yet**.
- A custom browser path exists as an escape hatch, not as a complete adapter.

Do not describe Camoufox as supported, installed or working until the adapter,
transport and tests are in the tree. Use **current**, **experimental** or
**planned** for every engine claim.

Historical names are compatibility, not scope:

- package name `shardx-launcher`
- data directory `shardx-launcher`
- crate and service names `shardbrowser-*`
- releases before the rename were named `ShardBrowser Launcher`
- MCP environment variables `SHARDX_API` / `SHARDX_TOKEN`
- team-server environment variables `SHARDBROWSER_TEAM_*`

Generic UI and docs should say **profile**, **browser**, **engine** and
**launcher**, not a specific engine brand. The launcher's own name is
**ScBrowser**; **ShardBrowser** is the current engine, not the app.

## Read first

1. `CONTEXT.md` — domain vocabulary and UI wording.
2. `README.md` — user-facing overview and current engine status.
3. `docs/ENGINES.md` — engine adapter contract and Camoufox plan.
4. `e2e/README.md` — test modes and commands.

When these disagree, `CONTEXT.md` wins for vocabulary, `docs/ENGINES.md` wins for
engine architecture, and the code wins for current behavior.

## Commands

```bash
npm install                 # dependencies; `npm run build` builds the UI kit first
npm run dev:mock            # Vite + mock backend at http://127.0.0.1:1420
npm run tauri dev           # desktop app with hot reload
npm run build               # UI kit + tsc + Vite production build
npm run check               # tsc, lint, i18n, classes, kit, scripts, unit, contrast, colors
npm run lint
npm run check:i18n
npm run test:unit
npx playwright test e2e/<spec>.spec.ts
npx playwright test --list  # verify all specs still collect
```

`npm run check` does not run Playwright. Run the relevant e2e spec when touching
UI behavior, and at least `npx playwright test --list` after adding/removing
specs.

## Repository map

```text
src/app/             shell, routes, first-run gate
src/entities/        domain stores and models
src/features/        user actions and dialogs
src/pages/           routed pages
src/widgets/         composed UI surfaces
src/shared/          i18n, types, UI primitives, helpers
src-tauri/src/       Tauri backend, engine runtime, launch, automation runner
crates/              shared Rust crates
mcp/                 MCP server (CDP today)
sdks/                ShardBrowser-only standalone SDKs
team-server/         self-hosted team/sync server
ui-kit/              shared React UI kit
e2e/                 Playwright tests
docs/                screenshots, engine notes, examples
```

## Engine work

The target adapter contract is in `docs/ENGINES.md`. Follow it.

Rules:

- Keep the launcher profile as the source of truth. Engine payloads are derived
  and reproducible by the adapter.
- Branch on **capabilities**, not engine names, in shared code.
- A control the engine cannot honor is hidden or disabled; never write a silent
  no-op value.
- Do not leak CDP assumptions into generic layers. Camoufox uses WebDriver BiDi
  through Firefox's Remote Agent and Playwright's Firefox client.
- Do not reuse ShardBrowser fingerprint JSON for Camoufox. Camoufox draws its
  identity with `fpgen` as a whole; manual field overrides cause inconsistency.
- Do not assume Chromium extensions, Chromium cookie encryption, the ShardBrowser
  `Motion` domain or Chromium launch switches apply to every engine.
- Changing an existing profile's engine is a migration, not a dropdown flip.
- Keep engine-specific code in `src-tauri/src/runtime.rs`, `launch.rs` or a
  dedicated adapter module. Do not spread product checks through profile, proxy,
  team, automation or UI code.

Current ShardBrowser-specific areas to inspect before generalizing:

- `src-tauri/src/runtime.rs` — download, manifest, install, migration.
- `src-tauri/src/launch.rs` — launch switches, profile JSON, CDP assumptions.
- `src/widgets/FirstRunGate` — engine install gate.
- `src/pages/settings` — engine download and `Browser path`.
- `mcp/` — CDP browser tools.
- `sdks/` — ShardBrowser engine SDKs.
- `src/entities/profile` and `src/shared/types` — profile schema and sections.

## UI and copy

- Read `CONTEXT.md` before naming anything.
- Sentence case everywhere except the screen names **Trash**, **Settings** and
  **Peek**.
- Use the glossary verb table: Start/Stop, Assign, Move to Trash, Restore,
  Delete, Remove, Update, Move to folder, Pin/Unpin.
- “Browser” is the window a profile opens; “browser engine” is the runtime. Never
  “core”.
- "Fingerprint", never "template". “Template” is only a profile template.
- “This computer”, never “this machine”, “your machine” or “the host”.
- The local HTTP API is the **Local API**.
- One line of help per control; longer help goes behind a “Learn more about …”
  affordance.
- US English, curly quotes/apostrophes, no middle dot, no arrows or check marks
  in labels.
- All user-visible text is translated in `src/shared/i18n/locales/en.json`,
  `ru.json` and `zh.json`; `npm run check:i18n` must pass.
- Do not name an engine in generic UI unless the user is choosing/configuring an
  engine or the control is engine-specific.

## Code conventions

- TypeScript strict; no unused locals or parameters.
- Prefer existing stores, commands, hooks and UI primitives over new ones.
- UI primitives come from `src/shared/ui` or `@proxyshard/shardx-ui-kit`.
- Follow the surrounding comments and naming. Comments explain *why*, not
  restate code.
- Do not add a dependency without checking whether the repo already has the
  capability and whether licensing is acceptable.
- Keep changes scoped. Do not rename the product, packages, bundle identifier or
  release endpoints as part of a docs/normal feature change.

## Testing and done criteria

Before finishing a code change:

```bash
npm run check
npm run build
npx playwright test e2e/<affected-spec>.spec.ts
```

Also run `npx playwright test --list` if you add or remove e2e files.

For documentation-only changes, at least:

```bash
npm run check:i18n
npx playwright test --list
```

Review the rendered Markdown mentally for broken relative links, stale engine
claims and contradictory status (current vs planned).

## Security and data

- Never log or expose API tokens, proxy passwords, cookie contents or profile
  secrets.
- Profile data, cookies and sessions stay local unless the user configures team
  or personal sync.
- Team-server keys and databases are the user's responsibility; do not add
  telemetry or third-party analytics.
- Do not add analytics, ads, trials, purchase prompts or vendor-specific
  upsells. The project is intentionally clean of them.
