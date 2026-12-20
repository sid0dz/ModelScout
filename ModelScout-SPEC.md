# ModelScout — Build Specification

> **Instructions for the coding agent:** Build the complete desktop application described below from scratch. Follow this document literally. Where something is unspecified, choose the simplest secure option and note the choice in `README.md`. Do not ask the user to write any code. The final result must run with `npm install` then `npm start`, and must be packageable with `npm run dist`.

---

## 1. What it is

**ModelScout** is an Electron desktop app that lets a person paste an **API base URL** and an **API key**, then automatically:

1. **Detects the API format**: OpenAI-compatible, Anthropic (Claude)-compatible, or both.
2. **Fetches the full list of models** the endpoint exposes.
3. **Tests every model** with a tiny request and shows which ones work and which do not, with the reason for each failure.
4. **Saves the result** in an encrypted local history, so the user can come back and see which endpoints were tested, with their keys, and which models were available.

No code or terminal use is required from the end user. They open the app, set a password once, paste a URL and a key, and press one button.

**Target users:** people who use third-party or self-hosted AI gateways (New API, One API, LiteLLM, proxies, resellers) and need to quickly check what a key actually gives access to.

---

## 2. Tech stack

- **Electron** (latest stable) with plain **HTML / CSS / JavaScript** in the renderer. No frontend framework is required. Keep dependencies minimal.
- **Node.js 20+** features in the main process (built-in `fetch`, `crypto`, `fs`).
- **electron-builder** for packaging (Windows `.exe` installer, macOS `.dmg`, Linux `.AppImage`).
- No remote servers, no telemetry, no analytics, no auto-update calls home. The app talks only to the endpoint the user types in.

Use only well-maintained dependencies. Prefer Node's built-in `crypto` over third-party crypto packages.

---

## 3. Project structure

```
ModelScout/
├── package.json
├── README.md
├── LICENSE                  (MIT)
├── .gitignore               (node_modules, dist, *.vault)
├── src/
│   ├── main/
│   │   ├── main.js          (app lifecycle, window creation, IPC handlers)
│   │   ├── vault.js         (encryption, password setup/unlock/reset, storage)
│   │   ├── detector.js      (API format detection)
│   │   ├── scanner.js       (model listing + per-model testing)
│   │   └── errors.js        (error classification)
│   ├── preload/
│   │   └── preload.js       (contextBridge API, nothing else)
│   └── renderer/
│       ├── index.html
│       ├── styles.css
│       └── app.js           (UI logic)
└── assets/
    └── icon.png
```

---

## 4. Security requirements (critical)

### 4.1 Electron hardening

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`.
- The renderer never gets Node access. All privileged work happens in the main process and is exposed only through a small, explicit `contextBridge` API in `preload.js`.
- Set a strict **Content-Security-Policy** meta tag: `default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'none'`. The renderer makes **no network requests**; the main process does all of them.
- Block navigation and new windows (`will-navigate`, `setWindowOpenHandler` return deny).
- Validate every IPC message in the main process (types, lengths, URL format). Never trust renderer input.
- Never log API keys or the password, not in the console, not to files, not in error messages. When showing a key anywhere, mask it by default (`sk-ab••••••••wxyz`) with a "reveal" toggle.

### 4.2 Why requests run in the main process

The main process makes all HTTP calls, which avoids browser CORS restrictions and keeps keys out of the renderer's network layer.

---

## 5. Password and vault (core feature)

All saved data (endpoints, keys, history, model results) lives in **one encrypted vault file** inside Electron's `app.getPath('userData')` folder, for example `modelscout.vault`. Nothing sensitive is ever written in plain text.

### 5.1 First run: set a password

- If no vault file exists, show a **"Create your password"** screen before anything else.
- Fields: password, confirm password. Minimum 8 characters. Show a simple strength hint.
- Clear warning shown on this screen: *"This password encrypts everything saved in this app. It cannot be recovered. If you forget it, the only option is to reset the app, which deletes all saved data."*
- On submit, create the vault (see 5.3) with an empty history and open the main screen.

### 5.2 Later runs: unlock

- If a vault exists, show an **"Unlock"** screen with a password field and an **Unlock** button.
- Wrong password: show a generic error ("Wrong password") and add an increasing delay between attempts (for example 1s, 2s, 4s, up to 30s) to slow brute force.
- Correct password: derive the key, decrypt the vault into memory, open the main screen.
- The decrypted data stays **in memory only** and is never written to disk unencrypted.

### 5.3 Cryptography

- **Key derivation:** `scrypt` (Node built-in) with a random 16-byte salt, parameters at least `N=2^15, r=8, p=1`, 32-byte output. Store the KDF parameters in the vault header so they can be upgraded later.
- **Encryption:** **AES-256-GCM** with a fresh random 12-byte nonce for **every save**. Store `version`, `kdf params`, `salt`, `nonce`, `authTag`, and `ciphertext` in the file (JSON with base64 fields is fine).
- The GCM auth tag doubles as the wrong-password check: if decryption fails authentication, the password is wrong or the file was tampered with.
- Write the vault **atomically** (write to a temp file, then rename) so a crash cannot corrupt it.
- Keep the derived key in memory only while the app is unlocked. Zero out buffers when locking where practical.

### 5.4 Forgot password: reset everything

- The Unlock screen has a clearly visible **"Forgot password? Reset app"** button.
- Clicking it opens a confirmation dialog: *"This permanently deletes all saved endpoints, keys and history. This cannot be undone."* The user must confirm (for example by typing `RESET`).
- On confirm: securely delete the vault file (overwrite with random bytes if feasible, then unlink), clear any in-memory state, and return to the **"Create your password"** first-run screen. Everything is forgotten.

### 5.5 Extra vault behaviors

- **Lock button** in the main screen header: clears memory and returns to Unlock.
- **Auto-lock** after a configurable idle time (default 10 minutes, options: 5, 10, 30, 60, never). Also lock when the window is minimized if the user enabled that option.
- **Change password** option in Settings: asks for the current password, then a new one, re-encrypts the vault with a new salt.
- Settings themselves (auto-lock time, theme) are stored inside the encrypted vault too, except what is needed to show the Unlock screen.

---

## 6. Main screen: the scanner

### 6.1 Inputs

- **Base URL** field (required). Accept things like `https://api.example.com`, `https://api.example.com/v1`, or with a trailing slash.
- **API key** field (required), masked, with a reveal toggle and paste button.
- Optional **"Advanced"** section: custom request timeout (default 30 s), concurrency (default 5, range 1–20), custom test prompt (default `hi`), and a manual format override (Auto / OpenAI / Anthropic).
- One large **"Scan"** button. A **"Cancel"** button appears while scanning.

### 6.2 URL normalization

Write a helper that:
- Trims whitespace, adds `https://` if no scheme is given, removes trailing slashes.
- If the URL ends with `/v1` (or `/v1/`), treats that as the API root and does not add `/v1` again.
- Builds endpoint URLs from the normalized root, so the paths are always correct (`.../v1/models`, `.../v1/chat/completions`, `.../v1/messages`).

### 6.3 Step 1: format detection (`detector.js`)

Try both styles against the models endpoint, in parallel, with short timeouts:

| Style | Request | Headers |
|---|---|---|
| OpenAI | `GET {root}/v1/models` | `Authorization: Bearer <key>` |
| Anthropic | `GET {root}/v1/models?limit=1000` | `x-api-key: <key>`, `anthropic-version: 2023-06-01` |

Interpretation:
- HTTP 200 with a JSON body containing a `data` array → that style is **compatible**.
- 401/403 → the endpoint exists but rejects the key for that style. Record as "reachable, key rejected".
- 404 / connection error / non-JSON → "not supported" or "unreachable".
- Show a result chip for each style: **Compatible**, **Key rejected**, **Not supported**, or **Unreachable**. If both are compatible, show "Both" and let the scan test both styles.
- If neither works, show a clear message with the most likely cause (bad URL, wrong key, network problem, endpoint blocks listing) and offer to retry with manual model names (see 6.6).

### 6.4 Step 2: fetch all models (`scanner.js`)

- **OpenAI style:** read `data[].id` from the response.
- **Anthropic style:** read `data[].id`; follow pagination while `has_more` is true using `after_id=<last_id>`. Also keep `display_name` if present.
- Deduplicate, sort alphabetically, and show the count immediately ("Found 47 models") before testing starts.
- Some gateways return extra metadata (owner, created date). Keep it if present, but never depend on it.

### 6.5 Step 3: test every model

For each model, send a minimal chat request and record the outcome.

**OpenAI style**
```
POST {root}/v1/chat/completions
Authorization: Bearer <key>
{ "model": "<id>", "max_tokens": 5, "messages": [{"role":"user","content":"hi"}] }
```
- If the API rejects `max_tokens` (for example an error saying to use `max_completion_tokens`), **retry once** with `max_completion_tokens` instead.
- If it rejects the request because the model is not a chat model, classify it as **Not a chat model** (see below).

**Anthropic style**
```
POST {root}/v1/messages
x-api-key: <key>
anthropic-version: 2023-06-01
{ "model": "<id>", "max_tokens": 5, "messages": [{"role":"user","content":"hi"}] }
```

**Execution rules**
- Run with a **concurrency limit** (default 5) using a simple worker pool.
- Per-request timeout (default 30 s). Record the response time in milliseconds.
- On HTTP 429, wait using `Retry-After` if present (cap at 10 s) and retry up to 2 times before marking as **Rate limited**.
- Support **Cancel**: abort in-flight requests with `AbortController` and stop the queue.
- Stream progress to the UI per model as results arrive (do not wait for all to finish).

**Result statuses** (use `errors.js` to classify):

| Status | Meaning |
|---|---|
| ✅ **Working** | HTTP 200 and a valid response body |
| 🔒 **No access** | 401/403 or "model not allowed for this key" |
| ❓ **Not found** | 404 or "model does not exist" |
| ⏳ **Rate limited** | 429 after retries |
| 💸 **Quota/billing** | Insufficient quota, credit, or billing errors |
| 🧩 **Not a chat model** | Embedding, image, audio, moderation, or similar models that reject chat requests |
| ⚠️ **Error** | Other 4xx/5xx, malformed response, or upstream failure (show status code and message) |
| ⌛ **Timeout** | No response in time |
| 🌐 **Network** | Connection failed |

Always keep the **short error message** returned by the API (truncated to about 300 characters, with any key-like strings removed) so the user can see why a model failed.

### 6.6 Manual model entry (fallback)

If the endpoint blocks model listing (some do), let the user paste model names (one per line) and test those directly.

### 6.7 Results view

- A table: **Model**, **Status**, **Time (ms)**, **Detail**, and **Format** (if both styles were tested).
- A summary bar on top: total, working, failed, and a breakdown by status.
- **Search box** and **filters** (All / Working only / Failed only / by status).
- Sortable columns (name, status, time).
- **Copy** buttons: copy all working model names (one per line), copy the full table as CSV/JSON.
- **Export** to CSV and JSON (via the system save dialog, handled in the main process).

---

## 7. History (saved, encrypted)

Every completed (or cancelled with partial results) scan is **automatically saved** to the vault. Nothing extra for the user to do.

### 7.1 What is stored per scan

- Unique ID and timestamp.
- **Base URL** (as entered and normalized).
- **API key** (stored encrypted inside the vault, like everything else).
- Detected format(s) and detection results.
- **The full list of models that were found**, and **the per-model result** (status, time, detail message).
- Counts: total, working, failed.
- Scan settings used (timeout, concurrency, prompt).

### 7.2 Latest tested endpoints

- The Scanner screen shows a **"Recent endpoints"** list: the latest tested URL + key pairs (deduplicated by URL + key, most recent first, up to 20), each showing the masked key, the date, and a mini summary like "31 / 47 working".
- Clicking one **fills the URL and key fields** so the user can re-scan with one click.

### 7.3 History screen

- A **History** tab listing all saved scans, newest first, searchable by URL.
- Opening a scan shows the **same results table** as a live scan, including all the models that were available and how each one performed at that time.
- Actions per entry: **Re-scan** (loads URL + key into the scanner), **Compare with latest** (optional: highlights models that changed status between two scans of the same endpoint), **Export**, **Delete**.
- A **Delete all history** button (with confirmation) that keeps the password and vault but empties the history.
- Keys are masked in the list with a **reveal** toggle per entry and a **copy key** button.

---

## 8. User interface

### 8.1 Layout

- A single window with three views reachable from a top bar or sidebar: **Scan**, **History**, **Settings**. Plus a **Lock** button.
- First-run and Unlock screens are full-window, separate from the main layout.
- Responsive down to about 800×600. Default window size 1100×740.

### 8.2 Design direction

The design must feel like a focused developer utility, not a generic SaaS template.
- Calm, high-legibility interface with a clear dark theme and a light theme (follow system by default, switchable in Settings).
- Pick one restrained accent color for primary actions and the "Working" state; keep other status colors muted and consistent (green working, amber warnings, red failures, grey neutral). Do not rely on color alone: every status also has an icon and a text label.
- Use a clean system font stack for the interface and a monospace font only for model IDs, URLs, and keys.
- No decorative gradients, no heavy shadows, no animations except meaningful feedback (progress indicator while scanning, a short confirmation when something is copied).
- Visible keyboard focus, full keyboard navigation (Enter to scan, Esc to cancel dialogs), respects `prefers-reduced-motion`.
- Plain, direct copy. Buttons say what they do ("Scan endpoint", "Copy working models", "Reset app"). Error messages say what went wrong and how to fix it. Sentence case everywhere.

### 8.3 Progress and states

- During a scan: show a progress bar with "Testing 18 of 47", the live count of working and failed, and the table filling in live.
- Empty states are helpful: the empty History says *"No scans yet. Run your first scan and it will appear here."*
- Disable the Scan button while running; show Cancel instead.

---

## 9. Settings

- Theme (System / Light / Dark).
- Auto-lock timeout.
- Default timeout, concurrency, and test prompt.
- Change password.
- **Reset app** (same confirmation as in 5.4, available while unlocked too).
- About: version, license, link to the GitHub repository.

---

## 10. Error handling and edge cases

- Invalid URL → inline field error, do not start a scan.
- Endpoint returns HTML instead of JSON (wrong URL, login page) → say so explicitly ("The server returned a web page, not API data. Check the URL.").
- Self-signed or invalid TLS certificate → show a clear error. Optionally offer an **"Allow insecure certificate for this scan"** toggle, off by default and clearly labeled as risky.
- Very large model lists (500+) must stay responsive: render the table with virtualization or pagination.
- If the vault file is corrupted or tampered with (auth tag failure with a password that previously worked), show a message explaining that the file cannot be read and offer the Reset option.
- Handle app quit during a scan gracefully: save partial results if possible, never leave a half-written vault.

---

## 11. Packaging and repository files

- `package.json` scripts: `start` (run Electron), `dist` (electron-builder), and optionally `lint`.
- `electron-builder` config for Windows (NSIS), macOS (dmg), Linux (AppImage). App ID such as `com.modelscout.app`, product name `ModelScout`.
- `README.md` must include: what the app does, screenshots placeholder, install and run steps, how to build installers, a **Security** section describing the encryption (scrypt + AES-256-GCM, local-only storage, what happens on reset), a clear note that **a forgotten password cannot be recovered**, and a short disclaimer that scanning many models can consume API credits.
- `LICENSE`: MIT.
- `.gitignore`: `node_modules/`, `dist/`, `*.vault`, `.DS_Store`.

---

## 12. Acceptance checklist

The build is complete only when all of these are true:

- [ ] `npm install && npm start` opens the app on a clean machine.
- [ ] First run forces creating a password; the vault file exists afterwards and contains **no plain-text URL, key, or model names** (verify by opening the file).
- [ ] Restarting the app shows Unlock; the wrong password is rejected with increasing delay; the right one opens the app.
- [ ] "Forgot password? Reset app" deletes the vault, requires confirmation, and returns to the first-run password screen with no old data anywhere.
- [ ] Pasting an OpenAI-compatible URL and key detects "OpenAI", lists models, and tests each one with live progress.
- [ ] Pasting an Anthropic-compatible URL and key detects "Anthropic", follows pagination, and tests each model.
- [ ] A gateway that supports both is detected as "Both" and tests both styles.
- [ ] Bad key, bad URL, HTML response, timeout, and rate limit each produce a clear, correct message and status.
- [ ] Embedding or image models are labeled **Not a chat model**, not as a generic failure.
- [ ] Every scan is saved automatically; **Recent endpoints** shows the latest URL + key pairs and one click fills the form.
- [ ] History lets the user open any past scan and see all models that were available, with each model's status, time, and detail.
- [ ] Export to CSV and JSON works; Copy working models works.
- [ ] Lock button and auto-lock clear decrypted data from memory and return to Unlock.
- [ ] Change password re-encrypts the vault and the old password stops working.
- [ ] No API key or password appears in logs, console output, error dialogs, or crash messages.
- [ ] Renderer has no Node access and no network access (CSP `connect-src 'none'`).
- [ ] `npm run dist` produces an installer for the current OS.

---

## 13. Out of scope (do not build)

- Cloud sync, accounts, or any server component.
- Sending keys anywhere except the user-entered endpoint.
- Password recovery or "hint" features. Reset is the only path.
- Support for non-chat testing (embeddings, images, audio) beyond classifying them as **Not a chat model**. This can be a future feature.

---

*Project name: **ModelScout**. Suggested GitHub tagline: "Paste a URL and a key. See which models actually work."*
