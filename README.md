# Compdle Browser Extension

Public, auditable source code for **Compdle: Daily Puzzle Companion** (`v0.2.0`) for **Chrome / Edge / Brave** and **Firefox (140+)**, along with the full `@compdle/games` score parser library.

> **Mirror notice:** This repository is a clean, one-way release mirror published directly from the Compdle monorepo on every extension release so anyone can inspect, verify, and build the exact code shipped to the Chrome Web Store and Firefox Add-ons (AMO).

---

## Why This Code Is Public (Clipboard & Privacy Architecture)

Because this extension detects Share results on supported daily puzzle websites, you should be able to verify every line of code that touches copied text:

- **No `clipboardRead`, `tabs`, or `scripting` permissions:** Only `storage` and `alarms` are requested ([manifest.json](apps/extension/public/manifest.json)).
- **Minimal `host_permissions`:** Strictly `https://compdle.com/*` and `https://api.compdle.com/*`.
- **Write-only, gesture-gated capture ([game-hook.ts](apps/extension/src/content/game-hook.ts)):** Runs only on supported puzzle sites and intercepts `navigator.clipboard.writeText`, `navigator.share`, and `copy` events solely within **2.5 seconds** of a trusted user gesture (`event.isTrusted`). It never polls or reads existing clipboard contents.
- **Form-input exclusions:** Ignores `<input>` (including password fields), `contentEditable`, and writable `<textarea>` elements, and never reads `activeElement.value`.
- **Local matching & trimming ([game-bridge.ts](apps/extension/src/content/game-bridge.ts), [handlers.ts](apps/extension/src/background/handlers.ts)):** Non-matching text is dropped locally before leaving the page. Only matched puzzle blocks (`extractShareTextMatches` in `packages/games`) are stored or sent to `https://api.compdle.com/v1/scores`.
- **Strict sender authorization & token isolation ([handlers.ts](apps/extension/src/background/handlers.ts), [compdle-bridge.ts](apps/extension/src/content/compdle-bridge.ts)):** Background message handlers validate `sender.id` and per-context allowlists, and auth tokens are never sent to content scripts.
- **Kill switch (`autoCapture`):** Turn off **Auto-detect Share buttons** in extension settings at any time to disable page interception completely and use the popup's Manual Paste fallback instead.
- **No obfuscation, `eval()`, `innerHTML`, or remote code.**

### Key Files to Audit

| File | Responsibility |
| :--- | :--- |
| `apps/extension/public/manifest.json` | Permissions, `host_permissions`, and declarative content script matches |
| `apps/extension/src/content/game-hook.ts` | MAIN-world write-only, gesture-gated Share interception |
| `apps/extension/src/content/game-bridge.ts` | Isolated-world parser filtering and Shadow DOM toast UI |
| `apps/extension/src/content/compdle-bridge.ts` | Same-origin bridge on `https://compdle.com/*` for session & daily sync |
| `apps/extension/src/background/handlers.ts` | Sender checks, trimming, badge sync, and score submission |
| `apps/extension/src/shared/api.ts` | Every network request made by the extension |
| `packages/games/src/` | All supported puzzle score parsers (`extractShareTextMatches`) |

---

## Build & Verify From Source

### Prerequisites
- Node.js >= 20
- pnpm 12 (`corepack enable`)

### Build, Typecheck & Test

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
```

Build outputs:
- **Chrome / Chromium unpacked:** `apps/extension/dist/`
- **Firefox unpacked:** `apps/extension/dist-firefox/`

Package store-ready archives:

```bash
pnpm pack
```

Outputs `apps/extension/release/compdle-chrome-v<version>.zip` and `apps/extension/release/compdle-firefox-v<version>.zip`.

### Load Unpacked Locally

- **Chrome / Edge / Brave:** Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `apps/extension/dist`.
- **Firefox (140+):** Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on...**, and select `apps/extension/dist-firefox/manifest.json`.

Once loaded, click **Connect with Compdle Web / Google** (syncs via `https://compdle.com`) or sign in with email and password.

### Comparing Against Store Packages

Each GitHub Release tag (`vX.Y.Z`) is built automatically by GitHub Actions from this exact source with `SHA256SUMS.txt` attached. You can also unpack your installed Chrome Web Store `.crx` or Firefox `.xpi` archive and diff it against `apps/extension/dist/` or `apps/extension/dist-firefox/`.

---

## License

MIT License — see [LICENSE](LICENSE).
