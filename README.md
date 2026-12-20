<div align="center">
  <img src="assets/icon.png" alt="ModelScout icon" width="92" />
  <h1>ModelScout</h1>
  <p><strong>Paste a URL and a key. See which models actually work.</strong></p>
  <p>
    <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-0e8a5f?style=flat-square" /></a>
    <img alt="Electron 45" src="https://img.shields.io/badge/Electron-45-1f2429?style=flat-square" />
    <img alt="Node.js 20+" src="https://img.shields.io/badge/Node.js-20%2B-1f2429?style=flat-square" />
    <img alt="Platforms: Windows, macOS, Linux" src="https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux-6f7883?style=flat-square" />
    <a href="https://sidodz.de"><img alt="Author: Sidodz" src="https://img.shields.io/badge/author-Sidodz-0e8a5f?style=flat-square" /></a>
  </p>
  <p>
    <a href="#features">Features</a> &middot;
    <a href="#screenshots">Screenshots</a> &middot;
    <a href="#how-it-works">How it works</a> &middot;
    <a href="#install-and-run">Install</a> &middot;
    <a href="#security">Security</a> &middot;
    <a href="https://github.com/Sidodz/ModelScout/releases">Releases</a>
  </p>
</div>

![ModelScout scanner showing OpenAI and Anthropic detection, working and failed counts, and a model results table with status, TTFB and time columns](docs/screenshots/01-scan.png)

ModelScout is a desktop app for people who use third-party or self-hosted AI gateways: New API, One API, LiteLLM, proxies and resellers. Paste an API base URL and a key. ModelScout reads the model list, tests each model one at a time on Chat, Messages and Responses, and shows which ones work, which ones fail, and why.

- **Local only.** No account, no cloud sync, no telemetry, no auto-update. The app talks only to the endpoint you type in.
- **Private by design.** Every endpoint, key and scan is stored in one encrypted vault on your computer.
- **No terminal needed.** Open the app, create a password once, paste a URL and a key, press one button.
- **Bulk mode.** Test many endpoint and key pairs in one run and keep the results in History.
- **CC Switch import.** Add any working model to CC Switch with one click.

---

## Features

### Scan

- **Model list probing.** Probes `GET /v1/models` with OpenAI headers and Anthropic headers in parallel. Each style shows a chip: Compatible, Key rejected, Not supported or Unreachable. The lists are merged, deduplicated and sorted.
- **Model listing.** Reads `data[].id` from OpenAI-style responses. Follows Anthropic pagination while `has_more` is true, using `after_id`, and keeps `display_name`.
- **Sequential testing.** Models are tested strictly one at a time, with a delay between models. There is no parallel worker pool.
- **Three endpoint styles per model.** Each model is tested on **Chat** (`POST /v1/chat/completions`), then **Messages** (`POST /v1/messages`), then **Responses** (`POST /v1/responses`). The first success wins and the rest are skipped. If Chat fails with a message that mentions `/v1/responses`, Messages is skipped. See [Endpoint styles](#endpoint-styles).
- **429 handling with countdown.** On HTTP 429 the scan pauses for the configured wait, then retries the same request. After the max retries the model is marked **Rate limited** and the scan moves on. The UI shows a live countdown ("Rate limited, resuming in 42s"). Cancel stops any wait or delay at once.
- **Advanced settings.** Request timeout (default 30 s), delay between models (default 1000 ms), wait after HTTP 429 (default 60 s) and max retries after 429 (default 2). All saved in the encrypted vault and editable in Settings and Advanced options.
- **Client profiles.** Test whether a gateway allows Claude Code or Codex by their headers and body. Plain requests run first; a matching profile is tried only on a client-restricted error, or for every model when "Test all profiles" is on. See [Client profiles](#client-profiles).
- **Custom headers.** Add one-off headers in Advanced options for a single scan. Header values are never logged or saved to History.
- **Two timings per result.** **TTFB (ms)** is the time from the request start to the first response byte. **Time (ms)** is the full request time.
- **One row per model.** Each model is listed once. Its row shows the status, the Endpoint column with small Chat, Messages and Responses badges, TTFB, time, detail and the CC Switch button.
- **Results tools.** Search, filter chips, sortable columns (Model, Status, TTFB, Time), 100 rows per page, copy working model names, copy CSV/JSON, and export CSV/JSON through the system save dialog. Exports include TTFB.
- **Add to CC Switch.** Every working model has a CC Switch button: **Claude** for Messages, **Codex** for Chat, **Codex** for Responses. It opens a `ccswitch://` import link for that model and endpoint, so CC Switch can add the provider with one click. See [CC Switch import](#cc-switch-import).
- **Manual fallback.** If the endpoint blocks model listing, paste model names (one per line) in Advanced options and test them directly.

### Bulk test

- Switch the Scan form to **Bulk test** and paste one endpoint per line:

  ```text
  https://gateway-a.example.com/v1 | sk-abc123...
  https://gateway-b.example.com | sk-def456...
  # lines that start with # are ignored
  ```

- Separate the URL and the key with a space, comma, tab or `|`. Up to 100 endpoints per run.
- Endpoints run one after another with the Advanced options. The table shows each endpoint with a masked key, a state, and working / failed / total counts: All working, Partial, 0 working, Key rejected, Unreachable, Web page, not API, Failed, Cancelled or Not run.
- Select any endpoint to see its model results in the same table as a single scan, with the same filters, sort, copy, export and CC Switch tools.
- Each endpoint with results is saved to History as its own scan.

### History and vault

- **Automatic history.** Every finished scan, and every cancelled scan with partial results, is saved to the encrypted vault. History is searchable by URL.
- **Open a past scan.** See every model that was available, with its status, TTFB, time and detail message at that time. The CC Switch buttons work here too.
- **Re-scan.** Loads the URL and key into the scanner with one click.
- **Compare with latest.** Highlights models whose status changed since the newest other scan of the same endpoint.
- **Recent endpoints.** The Scan screen lists the latest 20 unique URL + key pairs. Click one to fill the form.
- **Keys are masked** by default (`sk-ab••••••••wxyz`) with a reveal toggle and a copy button. Copy is also available for the full table as CSV or JSON.
- **Lock and auto-lock.** Lock clears the decrypted data from memory. Auto-lock after 5, 10, 30 or 60 idle minutes, or never. Optional lock when the window is minimized.
- **Themes.** Dark, light, or follow the system.
- **Custom window chrome.** Frameless window with the app's own title bar, minimize, maximize/restore and close buttons.

---

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/02-scan-live.png" alt="Scan in progress with progress bar, live working and failed counts, and rows arriving in the table" />
      <p><strong>Live progress.</strong> Results arrive model by model while the scan runs.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/03-bulk.png" alt="Bulk test table with a partial endpoint, a rejected key and an unreachable host" />
      <p><strong>Bulk test.</strong> Test many endpoint and key pairs. Select one to see its models.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/04-history.png" alt="History list with saved scans, masked keys, working counts and actions" />
      <p><strong>History.</strong> Every scan is saved in the encrypted vault with its key and model list.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/05-history-compare.png" alt="History detail with a compare banner showing models that changed status and highlighted rows" />
      <p><strong>Compare with latest.</strong> See which models changed status between two scans of the same endpoint.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/06-scan-light.png" alt="Scan results in the light theme" />
      <p><strong>Light theme.</strong> Follow the system theme or pick dark or light in Settings.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/07-settings-light.png" alt="Settings screen with theme, auto-lock, scan defaults, password change and reset" />
      <p><strong>Settings.</strong> Theme, auto-lock, scan defaults, change password and reset app.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/08-unlock.png" alt="Unlock screen with a password field, Unlock button and Forgot password link" />
      <p><strong>Unlock.</strong> The vault opens only with your password. Wrong tries get longer delays.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/09-create.png" alt="First run screen with password fields and a warning that the password cannot be recovered" />
      <p><strong>First run.</strong> Create one password before anything else.</p>
    </td>
  </tr>
</table>

---

## How it works

<img src="docs/diagram.svg" alt="Flow: paste endpoint, detect format, list models, test every model, classify results, save to vault" width="100%" />

### Result statuses

| Status | Meaning |
| --- | --- |
| Working | Chat or Messages returned a valid response |
| Working (Responses only) | Only `/v1/responses` returned a valid response |
| Works only with client profile: `<name>` | Plain requests failed, a client profile made the model work |
| No access | 401/403, or the API says the model is not allowed for this key |
| No access (endpoint not allowed for this key group) | The API says the endpoint is not allowed for this key group |
| Not found | 404, or the API says the model does not exist |
| Rate limited | Still HTTP 429 after the max retries |
| Quota/billing | Insufficient quota, credit or billing error |
| Not a chat model | Embedding, image, audio, moderation or similar models that reject chat requests |
| Error | Other 4xx/5xx, malformed response or upstream failure (HTTP code and short message kept) |
| Timeout | No response within the timeout |
| Network | Connection failed, DNS error, TLS certificate error |

Each failed result keeps the short API message (at most 300 characters, with key-like strings removed). The Detail column starts with the endpoint that gave the winning error, for example `Chat: HTTP 404: model not found`.

### Endpoint styles

For each model, ModelScout sends these requests in order and stops at the first success:

| Order | Style | Request | Auth |
| --- | --- | --- | --- |
| 1 | Chat | `POST /v1/chat/completions` with `messages` and `max_tokens: 5` (retried once with `max_completion_tokens: 5` when the API asks for it) | `Authorization: Bearer <key>` |
| 2 | Messages | `POST /v1/messages` with `max_tokens: 5` and one user message | `x-api-key: <key>` and `anthropic-version: 2023-06-01` |
| 3 | Responses | `POST /v1/responses` with `{ "model", "input": "hi", "max_output_tokens": 16 }` | `Authorization: Bearer <key>` |

- If Chat fails with a message that mentions `/v1/responses`, Messages is skipped and the test goes to Responses.
- A model that only works on Responses gets the status **Working (Responses only)**.
- Streaming responses (`text/event-stream`) are read until the first valid event, then the stream is cancelled. The Codex profile uses this.
- The Endpoint column shows three small badges, one for Chat, Messages and Responses. Green means the endpoint worked, grey means it failed. Hover a badge for the exact message.

### Client profiles

A client profile changes headers and body to look like a real app. Two presets ship with the app and can be edited or reset in Settings → Client profiles:

- **Claude Code** on Messages: `User-Agent: claude-cli/<version> (external, cli)`, `x-app: cli`, `anthropic-beta: claude-code-20250219,...`, `anthropic-dangerous-direct-browser-access: true` and a system prompt that starts with `You are Claude Code, Anthropic's official CLI for Claude.`
- **Codex** on Responses: `User-Agent: codex_cli_rs/<version> (<OS> <version>; <arch>) <terminal>`, `originator: codex_cli_rs`, a random `session_id` per scan, `Accept: text/event-stream`, and a body with `stream: true`, `store: false`, `instructions` and `input` as an array of message items.

Rules:

- **Plain first.** Every model is tested with plain requests first.
- **Profile retry.** A matching profile is tried only when the plain error looks client-restricted (it mentions Claude Code, Codex, client, user-agent or a channel restriction).
- **Test all profiles.** The checkbox in Advanced options tests every profile for every model. It is off by default and multiplies the number of requests.
- **Placeholders.** Header values and body strings can use `{prompt}` (the test prompt) and `{uuid}` (a random UUID for the scan).
- **Result.** When a profile makes a model work, the status is **Works only with client profile: `<name>`**.
- **Custom headers.** The Custom headers field in Advanced options adds one-off `Name: value` headers to every request in that scan.

### Base URL handling

- `https://api.example.com`, `https://api.example.com/v1` and a URL with a trailing slash all work.
- A trailing `/v1` is treated as the API root and is not added twice.
- Only `http://` and `https://` URLs are accepted. User names and passwords in the URL are rejected.

### CC Switch import

Each working format line has a CC Switch button: **Codex** for OpenAI, **Claude** for Anthropic. It builds a deep link and opens it with the system:

```text
ccswitch://v1/import?resource=provider&app=claude&name=API.PROVIDER&homepage=https%3A%2F%2Fapi.provider.com&endpoint=https%3A%2F%2Fapi.provider.com&apiKey=sk-...&model=claude-sonnet-4-5
```

- **Provider name.** The host name between the protocol and the TLD, in upper case: `https://api.provider.com/v1` becomes `API.PROVIDER`. Domains such as `.co.uk` lose two labels (`provider.co.uk` becomes `PROVIDER`). IP addresses and `localhost` stay as they are.
- **Messages.** `app=claude`. The endpoint has no `/v1`, because Claude Code adds `/v1` itself.
- **Chat.** `app=codex`. The endpoint ends with `/v1`, and the link adds `apiFormat=openai_chat`.
- **Responses.** `app=codex`. The endpoint ends with `/v1`, and the link adds `apiFormat=openai_responses`.
- **`homepage`.** The site root, without `/v1`.
- **`apiKey` and `model`.** The key and the model name of that row.
- The link contains the API key, as the CC Switch link format requires. The app passes the link to the system and does not show or log it.

---

## Install and run

### Download

Prebuilt installers are on the [Releases page](https://github.com/Sidodz/ModelScout/releases):

| OS | File |
| --- | --- |
| Windows | `ModelScout Setup <version>.exe` |
| macOS | `ModelScout-<version>.dmg` |
| Linux | `ModelScout-<version>.AppImage` |

The installers are not code-signed. Windows SmartScreen may ask for confirmation. On macOS, open the app with right-click → **Open** the first time.

### From source

Requirements: Node.js 20 or newer, and Windows, macOS or Linux.

```bash
git clone https://github.com/Sidodz/ModelScout.git
cd ModelScout
npm install
npm start
```

On first run, the app asks you to create a password. On later runs, it asks you to unlock the vault.

Run the syntax check:

```bash
npm run lint
```

### Build installers

```bash
npm run dist
```

`electron-builder` writes the installer for the current OS to `dist/`:

| OS | Output |
| --- | --- |
| Windows | NSIS installer (`.exe`) |
| macOS | `.dmg` |
| Linux | `.AppImage` |

The app ID is `com.modelscout.app`. The installer is not code-signed unless you configure your own certificate.

### Create a release

The workflow in `.github/workflows/release.yml` builds all three installers and publishes a GitHub Release when you push a version tag:

```bash
npm version patch --no-git-tag-version
git commit -am "Release v1.0.1"
git tag v1.0.1
git push origin main v1.0.1
```

The tag must match the `version` in `package.json`. The workflow runs `npm ci`, `npm run lint`, `npm run dist` on Windows, macOS and Ubuntu, then attaches the `.exe`, `.dmg` and `.AppImage` to the release with auto-generated notes. It uses the built-in `GITHUB_TOKEN`, so no extra secrets are needed.

---

## Security

- **One vault file.** All data lives in `modelscout.vault` inside Electron's `userData` folder. Nothing is written in plain text.
- **Key derivation.** scrypt (Node built-in `crypto`), random 16-byte salt, `N=2^15`, `r=8`, `p=1`, 32-byte key. Parameters are stored in the vault header so they can be upgraded later.
- **Encryption.** AES-256-GCM with a new random 12-byte nonce on every save. The file stores `version`, `kdf`, `salt`, `nonce`, `tag` and `data`. The GCM auth tag also checks the password.
- **Atomic writes.** Each save writes a temp file, flushes it, then renames it over the vault. A crash cannot leave a half-written vault.
- **Memory only.** The derived key and decrypted data stay in the main process while unlocked. They are cleared on lock, auto-lock, lock on minimize, reset and quit.
- **Wrong password.** Shows "Wrong password" and waits 1 s, 2 s, 4 s ... up to 30 s before the next try. A corrupted vault shows a clear message and offers Reset.
- **Reset app.** Overwrites the vault file with random bytes, deletes it, clears memory and returns to the first-run screen. All saved data is gone.
- **Renderer isolation.** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`. The renderer has no Node access and no network access. Content-Security-Policy: `default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'none'`. Navigation and new windows are blocked. Every IPC payload is validated in the main process.
- **Keys never logged.** API keys and the password are not written to logs, files, dialogs or error messages. Key-like strings are removed from API error messages.
- **Profiles and custom headers.** Client profiles are stored only in the encrypted vault. One-off custom headers stay in memory for one scan. Header values are never logged, never shown in error details, and never saved to History.
- **CC Switch links.** The main process checks the scan URL and the key, builds the `ccswitch://` link, and gives it to the operating system. The link holds the API key because the CC Switch link format needs it. The app does not log or display the link.
- **Insecure TLS.** The "Allow insecure TLS certificate for this scan" toggle is off by default and labeled risky. It turns off certificate checks for that scan only, then restores the previous setting.

> [!WARNING]
> **A forgotten password cannot be recovered.** The vault has no backdoor and no password hint. If you forget the password, the only option is **Forgot password? Reset app**, which permanently deletes all saved endpoints, keys and history.

### Choices where the spec was open

- A corrupted vault shows a message and asks for a reset.
- A scan that stops before listing any model is not saved to History.
- Bulk lines with no detected format use the OpenAI model list unless you pick a style override.
- The vault password must be 8 to 256 characters.
- Models are tested one at a time. The Endpoint badges show which of Chat, Messages and Responses worked. The CC Switch button shows only on working models: Messages imports as Claude Code, Chat and Responses import as Codex.
- Client profiles run only after a client-restricted plain error, unless "Test all profiles" is on.
- Custom headers are not saved to History or to the vault.
- The custom title bar uses IPC buttons instead of the operating system frame.

---

## Disclaimer

Scanning models sends one real request per model and can use API credits or quota on your key. A both-format scan sends two requests per model. Use a low concurrency or a short model list on metered endpoints.

---

## Project structure

```text
ModelScout/
├── package.json
├── package-lock.json
├── README.md
├── LICENSE
├── .gitignore
├── .github/
│   └── workflows/
│       └── release.yml      tag-driven build + GitHub Release
├── assets/
│   └── icon.png
├── docs/
│   ├── diagram.svg
│   └── screenshots/
├── src/
│   ├── main/
│   │   ├── main.js          app lifecycle, frameless window, IPC handlers, bulk queue
│   │   ├── vault.js         scrypt + AES-256-GCM vault, atomic writes, reset
│   │   ├── detector.js      URL normalization and API format detection
│   │   ├── scanner.js       model listing, per-model tests, TTFB, worker pool
│   │   ├── errors.js        status classification and key scrubbing
│   │   ├── profiles.js      client profile presets and validation
│   │   └── ccswitch.js      CC Switch deep link builder
│   ├── preload/
│   │   └── preload.js       contextBridge API
│   └── renderer/
│       ├── index.html
│       ├── styles.css
│       ├── app.js
│       └── fonts/           Geist and Geist Mono (local woff2 files)
```

### Tech stack

- Electron 45 with plain HTML, CSS and JavaScript in the renderer. No frontend framework.
- No runtime dependencies. The main process uses Node.js built-ins: `fetch`, `crypto` and `fs`.
- electron-builder for Windows NSIS, macOS DMG and Linux AppImage.
- GitHub Actions for tag-driven releases.
- Geist and Geist Mono variable fonts, bundled locally. The renderer makes no external requests.

---

## Author

**Sidodz** — [sidodz.de](https://sidodz.de) · [github.com/Sidodz](https://github.com/Sidodz)

## License

[MIT](LICENSE) &copy; 2026 Sidodz
