# Browser engines and adapters

**ScBrowser** is the desktop launcher. **ShardBrowser** is the current engine it
runs; the two names are not interchangeable.

The launcher is a control plane for browser profiles. A browser engine is the
runtime that actually opens a profile. The launcher must not encode one engine's
assumptions in its profile store, proxy layer, team features or UI.

This document is the target contract. The repository is still being
generalized: the current implementation has ShardBrowser-specific runtime and
launch paths, and Camoufox support has not landed yet.

## Status

| Engine | Status | Runtime | Debug transport | Identity model |
|---|---|---|---|---|
| ShardBrowser | Current default | Chromium/Blink 158 | CDP | Chromium patches plus a profile JSON schema |
| Camoufox | Planned | Firefox/Gecko | WebDriver BiDi through Firefox Remote Agent | `fpgen` identity injection |
| Custom Chromium-compatible binary | Experimental | Chromium-compatible | CDP when available | Whatever the binary supports |

An engine is not just a different executable. Each engine has a different
profile schema, a different launch surface, a different debugging protocol and
different extension and cookie formats. The adapter is the boundary between the
launcher's engine-neutral objects and those differences.

## Adapter contract

Every engine adapter should provide:

| Concern | What the adapter answers |
|---|---|
| Identity | Stable engine id, display name and version. |
| Binary | How to resolve, install and update the engine binary. |
| Profile translation | How to turn a launcher profile into launch options or an engine config. |
| Session | Start, stop and observe one engine process with a per-profile data directory. |
| Debug transport | A CDP endpoint, a WebDriver BiDi endpoint, or no remote control. |
| Capabilities | Fingerprint fields, proxy/UDP support, extensions, cookies, mobile profiles, touch, headless modes, automation commands. |
| Migration | What to do when the engine version or profile schema changes. |
| Licensing | What the launcher may bundle or download, and what the user must fetch separately. |

The adapter may expose a capability as unsupported. The UI must hide or disable
the control; it must not write a value the engine ignores.

### Suggested Rust shape

This is a target shape, not current code:

```rust
pub trait EngineAdapter {
    fn id(&self) -> &'static str;
    fn display_name(&self) -> &'static str;
    fn resolve_binary(&self, settings: &Settings) -> Result<PathBuf>;
    fn capabilities(&self) -> EngineCapabilities;
    fn launch_config(
        &self,
        profile: &Profile,
        proxy: Option<&Proxy>,
    ) -> Result<EngineLaunchConfig>;
    fn debugging(&self) -> DebugTransport;
    fn migrate_profile(&self, profile: &mut Profile) -> Result<()>;
}
```

The launcher's `Profile` remains the source of truth. The engine payload is
derived data and must be reproducible from the profile plus the adapter version.

## Transports

### CDP

The ShardBrowser engine exposes Chrome DevTools Protocol. Current automation,
the local API's `start?cdp=true` response, MCP browser tools and the SDKs use it.
The ShardBrowser engine also adds a `Motion` domain for human input and touch
gestures; that domain is engine-specific.

### WebDriver BiDi

Camoufox ships Firefox's Remote Agent. Launching it with
`--remote-debugging-port` serves WebDriver BiDi; Playwright's Firefox client can
connect with `firefox.connect(...)`. There is no CDP endpoint.

New transport-independent surfaces must not assume:

- a `cdp_url` field;
- Chrome-only `Page`, `Runtime`, `Input` or `Motion` domains;
- Chromium command-line switches;
- Chromium `.crx` extensions;
- Chromium cookie encryption formats.

A transport abstraction should expose the operations the launcher actually
needs (start, stop, open a page, navigate, evaluate/inspect, input) and let each
adapter implement them with CDP or BiDi.

## Camoufox integration plan

Camoufox is a Firefox-based anti-detect browser. Its browser code is MPL-2.0;
its Python and TypeScript packages are MIT. It is not bundled, downloaded or
launched by this repository yet.

### What Camoufox provides

- Firefox with fingerprint-injection patches and `fpgen` identities.
- Launch options for `os`, `proxy`, `geoip`, `locale`, `screen`, `window`,
  `fonts`, `headless`, `humanize`, `addons` and persistent contexts.
- `geoip` resolves timezone, locale, geolocation and WebRTC IP from the proxy
  exit when given a proxy.
- Playwright support through `Camoufox(...)` and the Firefox client.
- WebDriver BiDi through Firefox's Remote Agent.
- Desktop identities only; `is_mobile` is ignored.
- One browser build paired with each package release; `camoufox set` can change
  the paired build with a warning.

### What the adapter must not do

- Do not pass Playwright `user_agent`, `timezone`, `geolocation`, `screen` or
  `navigator.*` values by hand. Camoufox draws the identity as a whole; setting
  one field leaves the others describing a different machine.
- Do not reuse ShardBrowser fingerprint JSON as a Camoufox preset. The schemas
  and the reserved values differ.
- Do not assume CDP, Chromium extensions, Chromium cookie encryption or the
  `Motion` domain.
- Do not use `launch_server` with a persistent context. Camoufox persistent
  contexts use `persistent_context` plus `user_data_dir` and cannot be served.

### Integration checklist

1. Add an engine id to the persisted profile and settings model, with a safe
   default for existing profiles.
2. Add an engine registry and the Rust adapter boundary.
3. Put the current ShardBrowser runtime/launch code behind the first adapter.
4. Add a transport abstraction for CDP and WebDriver BiDi.
5. Add the Camoufox adapter: binary resolution, identity options, persistent
   context, proxy/geoip mapping, version pairing and migration.
6. Make the profile editor capability-driven: hide Chromium-only fields for
   Camoufox and Camoufox-only fields for ShardBrowser.
7. Split extension, cookie, bookmark and automation behavior by capability.
8. Add engine-level tests for profile translation, launch/stop, transport
   connect and upgrade of existing profiles.
9. Document the engine in this file and keep README claims honest.
10. Do not mark Camoufox as available until the adapter is wired end to end.

## Engine-neutral profile rules

The launcher profile may store an engine id and engine-specific payload, but the
following stay engine-neutral:

- profile id, name, notes, folder, tags, color, pin, timestamps;
- proxy binding and proxy id;
- per-profile data directory and Trash retention;
- team ownership and access rights;
- automation project membership and scheduling;
- local API identity and Bearer token;
- sync conflict handling.

Engine-specific values belong behind the adapter and must be readable back by
the same adapter. Changing the engine on an existing profile is a migration, not
a dropdown flip.

## UI and documentation rules

- Generic UI says **engine**, **browser profile** and **launcher**, not a
  product name.
- Engine-specific controls may name the engine only inside their capability
  section or when the user is choosing an engine.
- A feature the engine cannot support is hidden or disabled; it never silently
  writes a no-op value.
- README and docs must state whether an engine is **current**, **experimental**
  or **planned**.
- Screenshots and benchmark claims belong to the engine that produced them.

## Existing code to review first

- `src-tauri/src/runtime.rs` — engine download, manifest, install and migration.
- `src-tauri/src/launch.rs` — profile-to-process launch path and switches.
- `src/shared/types` and `src/entities/profile` — profile and section types.
- `src/pages/settings` — engine download and browser path settings.
- `src/widgets/FirstRunGate` — engine installation gate.
- `mcp/` — CDP-based browser tools.
- `sdks/` — ShardBrowser-only standalone SDKs.

When in doubt, add a capability flag rather than an engine-name branch. Branch by
what the engine can do, not by which product it is.
