<h1 align="center">Browser Profile Launcher</h1>

<p align="center">
  <strong>A local-first desktop launcher for isolated browser profiles, proxies and automation.</strong><br>
  One workspace, pluggable anti-detect browser engines.
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#engines">Engines</a> ·
  <a href="#launcher-features">Features</a> ·
  <a href="#quick-start">Install</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="../../releases">Releases</a>
</p>

> **Project status.** The current default engine is **ShardBrowser** (Chromium 158).
> **Camoufox** (Firefox/Gecko) support is planned. The launcher's profile store,
> proxy management, folders, tags, teams, automation projects and control
> surfaces are designed to stay engine-neutral; browser capabilities are exposed
> through an engine adapter.
>
> The historical package name `shardx-launcher`, the data folder
> `shardx-launcher`, and release artifacts named `ShardBrowser Launcher` are
> kept for compatibility. They do not mean the launcher is limited to that
> engine.

This is a desktop control plane, not another browser fork. It keeps isolated
browser identities, binds each one to a proxy, and starts the chosen engine on
demand. The engine does the fingerprint spoofing; the launcher owns the
workspace around it: profiles, proxies, cookies, extensions, bookmarks,
automation, teams and sync.

The launcher works with any HTTP/SOCKS5 proxy. No proxy provider is required,
bundled or preferred.

---

## Engines

The launcher is moving to an engine adapter model. The adapter owns the
engine-specific parts: how a profile is translated into launch options, how the
browser is started, how remote debugging is reached, which fingerprint fields
exist, and which extension format is accepted.

| Engine | Status | Runtime | Debug / automation transport | Fingerprint model | License |
|---|---|---|---|---|---|
| **ShardBrowser** | Current default | Chromium/Blink 158 | Chrome DevTools Protocol (CDP) | Patched inside Chromium; 220-profile starter library | Closed-source engine binary |
| **Camoufox** | Planned | Firefox/Gecko | WebDriver BiDi through Firefox Remote Agent and Playwright | `fpgen` identity injection, drawn as one coherent device | Browser: MPL-2.0; Python/TS packages: MIT |
| **Custom Chromium-compatible binary** | Experimental | Chromium-compatible | CDP, if the binary exposes it | Only what the binary supports | Depends on the binary |

### Current: ShardBrowser

ShardBrowser is the first fully wired adapter. It downloads a patched Chromium
engine, launches each profile with its own `user-data-dir`, and exposes CDP for
automation. The detailed Chromium surfaces are listed under
[the ShardBrowser engine reference](#shardbrowser-engine-reference).

### Planned: Camoufox

Camoufox is a Firefox-based anti-detect browser. It is **not integrated yet**.
The integration is not a matter of adding one download URL: Camoufox uses
Firefox's Remote Agent and WebDriver BiDi rather than CDP, and its identity is
drawn whole by `fpgen` instead of being patched into Chromium. See the
[Camoufox project](https://github.com/daijro/camoufox) for its own documentation.

The planned adapter will:

- translate launcher profiles into Camoufox launch options (`os`, `proxy`,
  `geoip`, `locale`, `screen`, `window`, fingerprint preset, persistent user
  data directory);
- open the debugging surface as WebDriver BiDi and let Playwright's Firefox
  client drive it;
- report Camoufox's capability set to the UI, so unsupported controls are
  hidden rather than silently ignored;
- treat Firefox add-ons separately from Chromium `.crx` extensions;
- keep ShardBrowser fingerprint JSON and Camoufox `fpgen` presets separate
  instead of mapping fields one-to-one.

See [docs/ENGINES.md](docs/ENGINES.md) for the adapter contract and the
Camoufox checklist. Until that work lands, `Camoufox` appears only in roadmap
documentation, not as an available engine.

### Custom binaries

Settings has a `Browser path` escape hatch for an advanced setup. It launches
the binary but still sends the current Chromium-oriented profile payload and
switches, so it is not a general engine adapter by itself. Use it only when you
know the target binary is compatible; otherwise add a proper adapter.

---

## Overview

The launcher manages hundreds of isolated browser identities side by side.
Each profile can have its own proxy, cookies, storage, extensions, bookmarks,
timezone/locale/geolocation, fingerprint and automation state. Profiles are
organized with folders, tags, views, pinning and a seven-day Trash.

The desktop UI, Local API and MCP server read and write the same local state.
The standalone SDKs are a separate way to run the ShardBrowser engine without
the launcher; they do not share the launcher's profile store.

The launcher exposes three shared-state surfaces, plus optional SDKs:

* **Desktop UI** — the daily workspace for profiles, proxies, extensions,
  bookmarks, automation and settings.
* **Local HTTP API** — a Bearer-token API on `127.0.0.1:40325` for scripts and
  CI jobs. Profiles, proxies, folders, trash, cookies, extensions and
  automation projects are exposed here.
* **MCP server** — a Model Context Protocol bridge for Claude Desktop, Cursor
  and other clients.
* **Standalone SDKs** — optional libraries for Python, Node and Rust. The
  current SDKs target the ShardBrowser engine specifically; they are not the
  engine-neutral launcher API.

The launcher itself is MIT-licensed. Engine licenses are separate; see
[Licensing](#licensing).

---

## Launcher features

These features belong to the launcher and do not depend on a particular
engine, unless a bullet says otherwise.

* **Profile workspace:** per-profile `user-data-dir`, persistent sessions,
  bulk import, folders, tags, views, pinning, cloning and a seven-day Trash.
* **Fingerprint editor:** platform, hardware, display, locale, noise and
  mobile controls. The fields shown and the values supported come from the
  selected engine adapter.
* **Fingerprint library:** the current ShardBrowser adapter ships a
  220-profile starter library. Other engines may use their own generator or
  preset format.
* **Proxy manager:** SOCKS5, HTTP and HTTPS; bulk paste import; per-proxy TCP,
  UDP and TLS checks; geo lookup; assignment to a profile by id or inline at
  launch. The proxy provider is independent of the launcher. An engine that
  ships proxy CA roots can verify the proxy's certificate before launch.
* **Geo consistency:** timezone, locale and geolocation can be resolved from
  the proxy exit country. The current ShardBrowser adapter applies these to
  the Chromium profile; a Camoufox adapter will pass them to `geoip`/identity
  options instead.
* **Team spaces and sync:** share profiles with a team, or carry your own
  profiles between computers, through a server you run yourself. Profiles are
  open on one computer at a time.
* **Synchronised windows:** one window drives a group while every other window
  repeats the action with its own motor profile.
* **Automation:** visual projects, recording, scheduled runs, run history, a
  fleet view and WASM modules. Engine-specific steps are capability-gated.
* **Human input engine:** clicks and keystrokes go through the browser's own
  input path rather than synthetic DOM events. Availability depends on the
  engine adapter.
* **Cookie I/O:** import and export Chromium cookie stores for the current
  ShardBrowser engine. Other engines need their own cookie format.
* **Extension library:** Chromium `.crx`/unpacked extensions for the current
  engine; Firefox add-ons are a separate future capability.
* **Bookmarks:** folder-bound bookmarks written into the browser profile when
  the engine supports it.
* **Movable data root:** profiles, user data, extensions and Trash can live in
  any folder or on any disk.
* **Extra launch arguments:** appended last for the selected engine.
* **Cross-platform:** macOS arm64, Windows x64 and Linux x64.

---

## Quick start

### Option A: download a release

Download the build for your OS from [Releases](../../releases). Current release
artifacts still use the `ShardBrowser-Launcher` name; that is the compatibility
name for this launcher.

* **macOS:** current builds are **unsigned** and not notarized. Gatekeeper
  blocks the first launch; open **System Settings → Privacy & Security** and
  choose **Open Anyway**, or run
  `xattr -dr com.apple.quarantine "/Applications/ShardBrowser Launcher.app"`.
  The published `.dmg` targets Apple Silicon (`aarch64`) only.
* **Windows:** builds are not Authenticode-signed, so SmartScreen may show
  *"Windows protected your PC"*. Choose **More info → Run anyway**.
* **Linux:** for `.AppImage`, run
  `chmod +x ShardBrowser-Launcher.AppImage && ./ShardBrowser-Launcher.AppImage`.
  For `.deb`, run `sudo apt install ./ShardBrowser-Launcher.deb`.

### Linux system dependencies

The bundled Chromium engine needs `unzip` and the shared libraries a Chromium
fork links against. On a fresh Debian/Ubuntu:

```bash
sudo apt install -y \
  unzip ca-certificates fonts-liberation \
  libnss3 libnspr4 libatk1.0-0 libatk-bridge2.0-0 libcups2 \
  libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 \
  libgbm1 libpango-1.0-0 libcairo2 libasound2 libxshmfence1
```

A future Camoufox adapter will have its own dependency list; Camoufox is not
installed by the current builds.

### Option B: build from source

From the repository root:

```bash
npm install
npm run tauri dev      # dev with hot reload
# or
npm run tauri build    # release bundle in src-tauri/target/release/bundle/
```

For the browser-only mock without Tauri:

```bash
npm run dev:mock       # Vite on http://127.0.0.1:1420
```

### First launch

With the ShardBrowser adapter selected, the app downloads the patched engine
(~200 MB) and its fingerprint library (~780 KB) from the engine's CDN, then
places both under:

* `~/Library/Application Support/shardx-launcher/` (macOS)
* `%APPDATA%\shardx-launcher\` (Windows)
* `~/.config/shardx-launcher/` (Linux)

Camoufox is not downloaded yet. Its adapter will choose its own install and
cache path once implemented.

---

## Usage

### 1. Desktop UI

Open *Proxies → Add proxy* and enter
`socks5://user:pass@host:port`, or paste a list for bulk import. *Test* runs a
TCP check, a UDP_ASSOCIATE probe and a geo lookup. Then open *Profiles*, select
a profile, choose *Bind proxy* and press *Start*.

The launcher:

* downloads or resolves the selected engine and prepares its profile payload;
* keeps one `user-data-dir` per profile, so cookies, cache and extensions stay
  isolated;
* resolves timezone, locale and geolocation from the proxy exit country when
  the adapter supports it;
* decides QUIC and WebRTC policy from the live UDP probe for the ShardBrowser
  adapter;
* reuses the same `user-data-dir` next time, so sessions continue where they
  left off.

### 2. Local automation API

The local API listens on `127.0.0.1:40325` by default (configurable in
*Settings → API & MCP*). Every endpoint except `GET /health` requires the
Bearer token shown there. The OpenAPI schema is in [openapi.yaml](openapi.yaml).

Profile CRUD, proxies, folders, trash, templates and automation projects are
engine-neutral. Starting a profile is not: with the current ShardBrowser adapter,
`start?cdp=true` returns a CDP WebSocket URL. A Camoufox adapter will expose its
WebDriver BiDi endpoint instead, under the same profile lifecycle.

```bash
TOKEN="<from Settings / API & MCP>"
BASE="http://127.0.0.1:40325"

# Current ShardBrowser engine: start in CDP mode and return the endpoint.
curl -s -X POST "$BASE/profiles/win-rtx4060/start?cdp=true&headless=false" \
     -H "Authorization: Bearer $TOKEN" | jq .
# -> {"id":"win-rtx4060","cdp_url":"ws://127.0.0.1:53217/devtools/browser/...","pid":48211}

curl -s -X POST "$BASE/profiles/win-rtx4060/stop" \
     -H "Authorization: Bearer $TOKEN"
```

Creating a profile with an extension and a generated fingerprint is shown
below. These fields currently use the ShardBrowser schema:

```bash
EXTENSION_ID="$(
  curl -s -X POST "$BASE/extensions" \
       -H "Authorization: Bearer $TOKEN" \
       -H 'Content-Type: application/json' \
       -d '{"url":"https://chromewebstore.google.com/detail/rabby-wallet/acmacodkjbdgmoleebolmdjonilkdbch"}' |
    jq -r '.id'
)"

FINGERPRINT="$(
  curl -s "$BASE/fingerprint/new" \
       -H "Authorization: Bearer $TOKEN" |
    jq -c '.fingerprint'
)"

jq -n \
  --arg extension "$EXTENSION_ID" \
  --argjson fingerprint "$FINGERPRINT" \
  '{
    name: "kz-01",
    color: "#2FCB80",
    extensions: [$extension],
    fingerprint: $fingerprint
  }' |
curl -s -X POST "$BASE/profiles" \
     -H "Authorization: Bearer $TOKEN" \
     -H 'Content-Type: application/json' \
     --data-binary @- | jq .
```

Temporary profiles with per-vector noise are also ShardBrowser-specific:

```bash
curl -s -X POST "$BASE/profiles/temporary" \
     -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
     -d '{
           "platform": "Windows",
           "proxy": "socks5://user:pass@host:1080",
           "noise": {
             "canvas": true,
             "webgl": { "enabled": true, "intensity": 0.0005 },
             "fonts": true
           }
         }'
```

The ShardBrowser engine API documentation lives at
[docs.shardx.com/eng/shardx-launcher-api](https://docs.shardx.com/eng/shardx-launcher-api/binding-and-lifecycle).
The API schema in this repository is [openapi.yaml](openapi.yaml).

### 3. MCP server

The MCP server lets Claude Desktop, Cursor and other MCP clients drive the
launcher's local API and, for the current CDP engine, a live profile through
[patchright](https://github.com/Kaliiiiiiiiii-Vinyzu/patchright-nodejs).

Because the browser tools currently use CDP, they work with the ShardBrowser
adapter and not with Camoufox. A Camoufox path will use Playwright's Firefox /
WebDriver BiDi connection instead.

The app does not run the server itself. Open *Settings → MCP server →
Download MCP server*, choose a folder, install its dependencies and register it
with your MCP client. See [mcp/README.md](mcp/README.md).

```json
{
  "mcpServers": {
    "shardx": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/mcp/index.js"],
      "env": {
        "SHARDX_API": "http://127.0.0.1:40325",
        "SHARDX_TOKEN": "<Bearer token>"
      }
    }
  }
}
```

The `SHARDX_*` environment names are kept for compatibility with existing MCP
configurations.

### 4. Standalone SDKs

The Python, Node and Rust SDKs are **ShardBrowser-engine SDKs**. They download
the ShardBrowser Chromium engine and its fingerprint library and launch profiles
without the desktop UI. They are not engine-neutral and do not use Camoufox.

* **Python:** [sdks/python/README.md](sdks/python/README.md), `pip install shardx`
* **Node:** [sdks/node/README.md](sdks/node/README.md), `npm install @proxyshard/shardx`
* **Rust:** [sdks/rust/README.md](sdks/rust/README.md), `cargo add shardx`

### 5. Team spaces and sync (self-hosted)

Team spaces and personal sync are launcher features, independent of the browser
engine. The server, database and profile sessions stay on a machine you
control.

With Docker:

```bash
docker run -d --name shardbrowser-team --restart unless-stopped \
  -p 8787:8787 -v shardbrowser-team:/data \
  -e SHARDBROWSER_TEAM_NAME='My team' \
  -e SHARDBROWSER_TEAM_BIND=0.0.0.0:8787 -e SHARDBROWSER_TEAM_DATA_DIR=/data \
  ghcr.io/<your-github-owner>/shardbrowser-team-server:latest
docker logs shardbrowser-team
```

The release workflow publishes the image under the repository owner. Replace
`<your-github-owner>` with that owner.

Or download `shardbrowser-team-server` for Linux x64/arm64, macOS arm64 or
Windows x64 from [Releases](../../releases) and run it:

```bash
chmod +x ./shardbrowser-team-server
SHARDBROWSER_TEAM_NAME='My team' SHARDBROWSER_TEAM_BIND=0.0.0.0:8787 \
  SHARDBROWSER_TEAM_DATA_DIR=./team-data ./shardbrowser-team-server
```

On first start the server prints an admin invite. Open the launcher's space
switcher, choose **Join a team…**, and paste it.

| Variable | Default | Meaning |
|---|---|---|
| `SHARDBROWSER_TEAM_BIND` | `127.0.0.1:8787` | Address and port to listen on. Use `0.0.0.0:8787` to accept other computers. |
| `SHARDBROWSER_TEAM_DATA_DIR` | `./data` | Folder with `team.sqlite` and `server.key`. |
| `SHARDBROWSER_TEAM_NAME` | `Team` | Team name, read on the first start only. |
| `SHARDBROWSER_TEAM_TRASH_DAYS` | `30` | Days a deleted team item stays in the team's Trash. |
| `SHARDBROWSER_TEAM_PUBLIC_URL` | `http://` + bind address | Address invites start with when the server is reached under another address. |

`shardbrowser-team-server --print-invite` prints a fresh admin invite at any
time. Plain HTTP on an IP address is fine: the launcher and server encrypt the
connection themselves and the invite pins the server key. Back up
`team.sqlite` and `server.key` together; the database cannot be read without the
key.

The server and its environment names still use the historical `shardbrowser`
prefix. The launcher and team features are engine-neutral.

---

## Architecture

```text
Desktop UI (React + Tauri)
        │
        ├── Local HTTP API ── MCP server ── external clients
        │
        ├── profile store, proxies, folders, tags, views, trash
        │
        ├── automation projects and run history
        │
        └── engine adapter
                ├── ShardBrowser (Chromium, CDP) — current
                └── Camoufox (Firefox, WebDriver BiDi) — planned
```

The profile is the launcher's object. The engine adapter turns it into the
payload that engine understands. The UI asks the adapter which capabilities are
available and hides controls the engine cannot honor.

The target adapter contract is documented in [docs/ENGINES.md](docs/ENGINES.md).
The short version:

* identify the engine and its version;
* resolve or install its binary;
* translate a launcher profile into engine options;
* launch and stop a session with a per-profile data directory;
* expose a debugging transport (CDP, WebDriver BiDi, or none);
* report fingerprint, extension, cookie, mobile and automation capabilities;
* migrate profiles when the engine build changes.

Current code still has ShardBrowser-specific runtime and launch paths. New work
should not spread those assumptions into generic profile, proxy, team or
automation code.

### Repository layout

```text
src/              React UI, stores, features and pages
src-tauri/        Tauri shell, Rust backend, engine runtime and automation runner
crates/           Shared Rust crates
mcp/              MCP server
sdks/             ShardBrowser engine SDKs (Python, Node, Rust)
team-server/      Self-hosted team/sync server
ui-kit/           Shared React UI kit
e2e/              Playwright tests
docs/             Screenshots, engine notes and examples
```

---

## Development

```bash
npm install
npm run dev:mock       # browser-only mock
npm run tauri dev      # desktop app
npm run check          # typecheck, lint, i18n, unit and design checks
npm run build          # production frontend build
npx playwright test    # e2e against the mock
```

Read [AGENTS.md](AGENTS.md) before changing code, and [CONTEXT.md](CONTEXT.md)
for the project vocabulary. Engine-specific work belongs behind the adapter;
generic docs should say "the launcher" or "the selected engine", not name
ShardBrowser or Camoufox.

---

## Licensing

The desktop launcher source in this repository — Tauri shell, React UI, Rust
source, MCP server, team server and SDKs — is available under the **MIT
License**. See [LICENSE](LICENSE).

Engine binaries are licensed separately:

* **ShardBrowser engine:** closed-source binary, downloaded by the current
  adapter. It is **not** covered by the launcher's MIT license. Its own terms
  prohibit reverse engineering, disassembly, decompilation or attempts to
  reconstruct its source, redistribution of a modified engine, and use of the
  engine in a commercial anti-detect, browser or fingerprint-spoofing product or
  service. Personal projects, web scraping, multi-accounting and integration
  with the launcher's API are permitted. Confirm the current upstream terms
  before redistributing the binary.
* **Camoufox:** not bundled yet. Its browser is MPL-2.0, and its Python and
  TypeScript packages are MIT; third-party notices apply when it is added.

Using the launcher does not require a proxy subscription. If you use the
ShardBrowser engine, its own terms may add restrictions; read them before
redistributing that engine.

---

## Roadmap

* add the Camoufox engine adapter and its WebDriver BiDi transport;
* make engine selection a first-class profile field;
* make extension, cookie, fingerprint and automation capabilities
  adapter-driven;
* keep the local API, MCP and team features working across engines;
* publish engine-specific documentation separately from this launcher README.

See [docs/ENGINES.md](docs/ENGINES.md) for the integration checklist.

---

## ShardBrowser engine reference

The sections below describe the current ShardBrowser adapter and its Chromium
capabilities. They are engine-specific; the launcher itself does not require
any of them, and the Camoufox adapter will have its own capability set.

### Fingerprint surfaces patched

All overrides are applied inside the browser engine. There is no JavaScript
shim layer, so configured values stay consistent in iframes, workers, developer
tools and headless mode.

* **Device identity:** user agent, platform, vendor, CPU cores, RAM,
  touch points, full Sec-CH-UA stack (brand, version, architecture,
  bitness, mobile, model) with stable GREASE.
* **Graphics:** WebGL renderer / vendor / extensions / limits, WebGPU
  adapter + limits, deterministic per-profile noise for Canvas, DOMRect
  and ClientRects, color gamut and HDR claims.
* **Audio:** sample rate, channel count, optional per-profile noise on
  raw audio samples.
* **Screen & window:** full resolution + available area + DPR + color
  depth, max-size cap so the OS won't resize past the claimed
  dimensions.
* **Locale:** timezone, ICU locale, primary language and the
  Accept-Language header auto-derived from the bound proxy's country.
* **Geolocation:** coordinates set manually or derived from the proxy's
  exit IP. Host GPS and Wi-Fi data are never used.
* **Network capability:** connection type, downlink, RTT, save-data,
  storage quota, JS heap limit, battery state, media-device counts.
* **TLS ClientHello:** Chrome 158 cipher suites and signature algorithms
  with extension shuffling. JA4, Akamai and Peetprint
  fingerprints match the browser version.
* **HTTP-3 over the proxy's UDP relay:** QUIC works end to end through
  SOCKS5. Origin hostnames are resolved by the proxy.
* **WebRTC policy:** `block` / `tcp_only` / `auto`. In `auto`, traffic
  uses the proxy's UDP relay. In the other modes, WebRTC candidates report the
  proxy exit IP, never the host. STUN / TURN targets on private
  networks are dropped.
* **Mobile profiles:** a profile claiming a phone behaves like one.
  Mouse and wheel reach the page as finger touches, the viewport lays
  out at mobile widths, screen orientation follows the claimed screen
  and can be turned over the debugging port, motion sensors report a
  device being held, and the font set is the handset's. Protected video
  at the level a phone claims is an opt-in switch per profile.
* **Speech voices:** full per-OS `speechSynthesis.getVoices()`
  enumeration (200+ macOS voices, SAPI + Google for Windows, Google-only
  for Linux).
* **Fonts:** a profile can declare the font set of the device it
  claims, and that set is all a page can find — the machine's own fonts
  stop being visible. Declared families the machine does not have are
  still measured as present, drawn with a face it does have, so a phone
  profile reports a phone's fonts rather than nothing. Names are
  declared in groups, because a device's font config mostly is: on
  Android, Arial, Helvetica, Tahoma and Verdana are one file and measure
  alike. Without a declared set the host's fonts flow through with a
  small per-profile subset hidden.
* **WebGPU on Linux:** a profile claiming a Linux desktop keeps
  `navigator.gpu` and answers the adapter request with nothing, which is
  what Chrome on Linux does — it ships with the service switched off.
  Without this the profile handed back the host machine's own adapter.
* **Google validation headers:** headers added by Google Chrome to
  requests for Google properties are reproduced, including `x-client-data`.
  Its absence is a strong reCAPTCHA bot signal.
* **WebAuthn:** platform-authenticator availability matches the
  claimed device.
* **Hardening:** Widevine pre-warmed per profile, headless markers
  stripped, devtools-protocol side-channels closed, sync hard-disabled,
  no keychain prompts, no Google account telemetry, no Privacy Sandbox
  enrollment data leaked.

---

### Current engine verification (ShardBrowser)

#### Network: QUIC + WebRTC over SOCKS5

The QUIC handshake completes end to end through the SOCKS5 UDP relay.
Twilio's UDP, TCP and TLS WebRTC tests pass without exposing the host IP.

| [browserleaks.com/quic](https://browserleaks.com/quic): QUIC `True`, JA4 matches Chrome | [networktest.twilio.com](https://networktest.twilio.com): every probe `Pass` |
|-------------------------------------------------------------|------------------------------------------------------------|
| <kbd><img src="docs/screenshots/01-browserleaks-quic.jpg" alt="QUIC over SOCKS5 UDP relay" width="100%"></kbd> | <kbd><img src="docs/screenshots/04-twilio-webrtc.jpg" alt="Twilio WebRTC network test" width="100%"></kbd> |

#### Bot / automation detection

<p align="center">
  <strong><a href="https://fingerprint.com/demo">fingerprint.com</a></strong><br>
  <sub>Bot, VPN, DevTools and browser tampering are not detected</sub>
</p>

<p align="center">
  <kbd><img src="docs/screenshots/03-fingerprint-com.jpg" alt="Fingerprint.com bot detection result" width="880"></kbd>
</p>

<p align="center">
  <sub>Additional fingerprinting test: <a href="https://deviceandbrowserinfo.com/are_you_a_bot">deviceandbrowserinfo.com/are_you_a_bot</a></sub>
</p>

#### Fingerprint consistency

| **Browser checker:** no issues across 9 categories | [pixelscan.net](https://pixelscan.net): Fingerprint **consistent** |
|-------------------------------------------------------------------|---------------------------------------------------------|
| <kbd><img src="docs/screenshots/02-proxyshard-checker.jpg" alt="Browser checker" width="100%"></kbd> | <kbd><img src="docs/screenshots/06-pixelscan.jpg" alt="Pixelscan fingerprint consistency result" width="100%"></kbd> |

#### Authenticity score

| [browserscan.net](https://www.browserscan.net): Authenticity 100%, locale honored | [antcpt.com](https://antcpt.com/score_detector/): reCAPTCHA v3 score **0.9** |
|-----------------------------------------------------------|------------------------------------------------------------|
| <kbd><img src="docs/screenshots/05-browserscan.jpg" alt="Browserscan authenticity score" width="100%"></kbd> | <kbd><img src="docs/screenshots/08-recaptcha-score.jpg" alt="reCAPTCHA v3 score" width="100%"></kbd> |


---

### Motion domain (CDP)

The current ShardBrowser adapter adds a `Motion` domain for pointer movement,
typing and touch gestures. It is engine-specific: a Camoufox adapter will
expose its own human-input path through WebDriver BiDi instead.

Once you have a CDP endpoint, the patched core provides a **`Motion`**
domain for pointer movement and keystrokes. It uses the same engine as
the browser's own *Human Type* menu item. Text is typed one key at a time
through the browser's input path. It is not pasted or set directly on the
element, and no script is injected.

The domain is merged into the browser-level protocol, so it is available
from the **browser** target but does not appear in `/json/protocol` or
`Schema.getDomains`. This is intentional. A client that knows the commands
can use them, while a page that enumerates the protocol cannot discover
them. The command names also differ from those used by other products
because matching a known tool's vocabulary would create its own
fingerprint.

| Command | Parameters | Returns |
| --- | --- | --- |
| `Motion.createPointer` | `x`, `y`, `paceScale?`, `seed?` | No fields |
| `Motion.glideTo` | `x`, `y`, `targetWidth?` | `durationMs` |
| `Motion.tap` | `button?`, `clickCount?` | `durationMs` |
| `Motion.dragTo` | `x`, `y`, `targetWidth?`, `button?` | `durationMs` |
| `Motion.wheel` | `deltaY`, `deltaX?` | `durationMs` |
| `Motion.enterText` | `text`, `allowTypos?` | `durationMs` |
| `Motion.pressKey` | `key`, `modifiers?` | `durationMs` |
| `Motion.destroyPointer` | No parameters | No fields |

* Coordinates are **viewport CSS pixels**.
* `targetWidth` is the element's real width. It feeds Fitts's law, so
  passing it is what makes a small target take longer to reach than a
  large one. Defaults to 32.
* `paceScale` multiplies the profile's own speed. A value of `1.0` keeps
  its default pace.
* `seed` overrides the profile's motor seed. Leave it unset in production
  so profiles do not end up moving identically.
* `allowTypos` lets the profile's typo rate introduce a mistake and
  correct it with a real backspace. Off by default, because it changes
  the value that ends up in the field.
* Call `createPointer` first. A session without a pointer answers every
  other command with an error instead of inventing an origin. A guessed
  starting point would produce the wrong duration and curve.

```python
# pip install websockets
import asyncio, json, websockets

CDP = "ws://127.0.0.1:53217/devtools/browser/..."  # from /profiles/{id}/start

async def main():
    async with websockets.connect(CDP, max_size=None) as ws:
        n = 0
        async def call(method, params=None):
            nonlocal n
            n += 1
            await ws.send(json.dumps({"id": n, "method": method,
                                      "params": params or {}}))
            while True:
                msg = json.loads(await ws.recv())
                if msg.get("id") == n:
                    if "error" in msg:
                        raise RuntimeError(msg["error"])
                    return msg.get("result", {})

        # Where the cursor starts. Not a movement.
        await call("Motion.createPointer", {"x": 20, "y": 20})

        # Aim at the field. Pass its real width.
        r = await call("Motion.glideTo", {"x": 640, "y": 360,
                                          "targetWidth": 220})
        print("moved in", r["durationMs"], "ms")

        await call("Motion.tap")                       # focus it
        await call("Motion.enterText", {"text": "hello there"})
        await call("Motion.destroyPointer")

asyncio.run(main())
```

The same sequence in Node over an existing Puppeteer connection:

```js
const s = await browser.target().createCDPSession();
await s.send("Motion.createPointer", { x: 20, y: 20 });
await s.send("Motion.glideTo", { x: 640, y: 360, targetWidth: 220 });
await s.send("Motion.tap");
await s.send("Motion.enterText", { text: "hello there" });
await s.send("Motion.destroyPointer");
```

Typing happens in real time. `enterText` returns only when the last key is
released, and `durationMs` reports how long it took. Allow as much time as
you would for a person typing the same text.

`wheel` scrolls with the device the profile's platform implies — a
trackpad on macOS, a notched wheel on Windows and Linux, where the
distance delivered is rounded to whole detents. It deliberately does not
move the pointer: a scroll happens under whatever the cursor is already
over. `pressKey` takes a UI Events name (`Enter`, `Tab`, `ArrowDown`,
`F5`) and resolves a printable character through the **profile's** keyboard
layout, so on a `ru-RU` profile the key a US layout calls `a` reports code
`KeyA`.

#### Finger gestures and the handset

A profile that claims a touchscreen has no cursor, and the core enforces
it in both directions: the pointer commands above are refused on such a
profile, and the ones below are refused on every other. A phone that
moves a cursor and hovers has contradicted itself before any statistical
check on the motion begins.

| Command | Parameters | Returns |
| --- | --- | --- |
| `Motion.touchTap` | `x`, `y`, `targetWidth?`, `tapCount?` | `durationMs` |
| `Motion.touchLongPress` | `x`, `y`, `holdMs?` | `durationMs` |
| `Motion.touchSwipe` | `fromX`, `fromY`, `toX`, `toY`, `flick?` | `durationMs` |
| `Motion.touchDrag` | `fromX`, `fromY`, `toX`, `toY`, `holdMs?` | `durationMs` |
| `Motion.pinch` | `x`, `y`, `scale`, `rotation?` | `durationMs` |
| `Motion.setOrientation` | `angle`, `turnMs?` | `angle`, `type`, `screenWidth`, `screenHeight`, `durationMs` |

* Unlike the pointer, a finger is **not on the glass between commands**.
  Each command places its own contacts, plays the whole gesture and lifts
  them, so there is no `createPointer` equivalent and no way to leave a
  contact down across two calls.
* The contact reported is offset from the point you ask for by the
  profile's own fat-finger bias plus per-tap scatter — the sensed centroid
  of a fingertip is not where its owner thinks it is. `targetWidth`
  defaults to 44, the smallest target the platform guidelines call
  tappable.
* There is **no touchScroll and no fling command**, and that is not an
  omission. Gestures are built in the browser out of the touch stream, so
  a real swipe produces `GestureScrollBegin/Update/End` and
  `GestureFlingStart` with the velocity the browser's own tracker fitted
  from the last 100 ms of the stroke. `flick` decides whether the finger
  lifts while still moving.
* `touchDrag` differs from `touchSwipe` in the one way that decides
  everything: the contact stays still, inside the tap slop, until the
  long-press timers have fired. That is when a page's drag-and-drop
  starts. A stroke that begins earlier is a scroll.
* `pinch` fails rather than producing a gesture the browser will not
  recognise — the initial separation must clear the minimum scaling span
  and the span must then change by more than the slop. A pinch below those
  thresholds delivers DOM touch events and no zoom at all, which looks
  like success and is not.
* `setOrientation` is **physical and takes time**. The pose the sensors
  report starts moving first and the screen angle commits at the end of
  the ramp, 150–500 ms later, which is the order a handset produces. It
  answers once the new angle has reached every renderer, so `screen.width`
  read straight afterwards is already the turned one. `angle` is 0, 90,
  180 or 270; anything else is refused rather than rounded. It is refused
  too on a profile with no motion sensors: a device with no accelerometer
  cannot notice that it has been turned.

```js
const s = await browser.target().createCDPSession();
await s.send("Motion.touchSwipe", { fromX: 200, fromY: 600,
                                    toX: 200, toY: 200, flick: true });
await s.send("Motion.touchLongPress", { x: 200, y: 300 });
await s.send("Motion.pinch", { x: 200, y: 400, scale: 2 });
const r = await s.send("Motion.setOrientation", { angle: 90 });
// r → { angle: 90, type: "landscape-primary", screenWidth: 844, ... }
```

In the desktop **Automation** section the same gestures are the *Touch*
palette — `touch.tap`, `touch.longPress`, `touch.swipe`, `touch.drag`,
`touch.pinch` and `screen.rotate` — and the ordinary steps become touches
by themselves on a phone profile: `click` taps, `rightClick` long-presses,
`scroll` and `swipe` use a finger. `hover` is the one that refuses, since
there is nothing to hover with.

---

Engine-specific details belong in this reference. The launcher-level docs above
stay true regardless of which engine is selected.
