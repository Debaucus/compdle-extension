# Compdle: Daily Puzzle Companion

**Track your daily puzzles automatically and compete with friends without pasting scores into group chats.**

[Compdle](https://compdle.com) is a free, zero-friction daily puzzle hub for **227+ games** including Wordle, Connections, Strands, Globle, Worldle, Travle, Framed, Bandle, Costcodle, Krillion, and more. Play your usual games on their official sites, keep your daily checklist in sync, and climb private leaderboards with family, friends, or coworkers.

**[Visit compdle.com](https://compdle.com)** · **[Extension Guide](https://compdle.com/extension)** · **[Browse All Games](https://compdle.com/games)** · **[Android App](https://compdle.com/android)** · **[Privacy Policy](https://compdle.com/privacy)**

---

## Get Compdle

| Platform | Link |
| :--- | :--- |
| **Chrome, Edge, Brave, Arc** | [Chrome Web Store](https://chromewebstore.google.com/detail/compdle-daily-puzzle-comp/gpmofjjiphdjpblncjcpafljadflgilf) |
| **Firefox (140+)** | [Firefox Add-ons (AMO)](https://addons.mozilla.org/en-GB/firefox/addon/compdle-daily-puzzle-tracker/) |
| **Android** | [Google Play Store](https://play.google.com/store/apps/details?id=app.compdle.mobile) |
| **Web App (any browser)** | [compdle.com](https://compdle.com) |

### What You Get With Compdle

- **Automatic score logging:** Click **Share** on a supported puzzle site and your result is parsed locally and synced straight to your Compdle account.
- **Private groups & leaderboards:** Create groups with an invite link, optional password, and custom game lists. Track daily, weekly, and all-time standings.
- **Spoiler-free until you play:** Group grids stay hidden until you submit your own score (or mark **Give up**) for that day.
- **Today's Checklist & toolbar badge:** See which daily games are still left to play, which ones are waiting for UTC reset, and jump straight to each game.
- **227+ supported daily games:** Word, logic, geography, trivia, movies, music, math, sports, food, and visual puzzles. [Explore the full catalog](https://compdle.com/games).
- **21 languages & Morning / Evening themes:** Synced seamlessly with your browser and [compdle.com](https://compdle.com) account.

---

## Why This Repository Is Public (Clipboard & Privacy Architecture)

This repository publishes the complete, auditable source code for **Compdle: Daily Puzzle Companion** (`v0.2.0`) and the entire `@compdle/games` score parser library so anyone can verify every line of code that touches copied text.

- **No `clipboardRead`, `tabs`, or `scripting` permissions:** Only `storage` and `alarms` are requested ([manifest.json](apps/extension/public/manifest.json)).
- **Minimal `host_permissions`:** Strictly `https://compdle.com/*` and `https://api.compdle.com/*`.
- **Write-only, gesture-gated capture ([game-hook.ts](apps/extension/src/content/game-hook.ts)):** Runs only on supported puzzle sites and intercepts `navigator.clipboard.writeText`, `navigator.share`, and `copy` events solely within **2.5 seconds** of a trusted user gesture (`event.isTrusted`). It never polls or reads existing clipboard contents.
- **Form-input exclusions:** Ignores `<input>` (including password fields), `contentEditable`, and writable `<textarea>` elements, and never reads `activeElement.value`.
- **Local matching & trimming ([game-bridge.ts](apps/extension/src/content/game-bridge.ts), [handlers.ts](apps/extension/src/background/handlers.ts)):** Non-matching text is dropped locally before leaving the page. Only matched puzzle blocks (`extractShareTextMatches` in `packages/games`) are stored or sent to `https://api.compdle.com/v1/scores`.
- **Strict sender authorization & token isolation ([handlers.ts](apps/extension/src/background/handlers.ts), [compdle-bridge.ts](apps/extension/src/content/compdle-bridge.ts)):** Background message handlers validate `sender.id` and per-context allowlists, and auth tokens are never sent to content scripts.
- **Kill switch (`autoCapture`):** Turn off **Auto-detect Share buttons** in extension settings at any time to disable page interception completely and use the popup's Manual Paste fallback instead.
- **No obfuscation, `eval()`, `innerHTML`, or remote code.**

> **Mirror notice:** This repository is a clean, one-way release mirror published on every extension release so anyone can inspect, verify, and rebuild the exact code shipped to the Chrome Web Store and Firefox Add-ons (AMO). Read the full [Compdle Privacy Policy](https://compdle.com/privacy).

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

Package store-ready archives (use `pnpm run pack`, not bare `pnpm pack`):

```bash
pnpm run pack
```

Outputs `apps/extension/release/compdle-chrome-v<version>.zip` and `apps/extension/release/compdle-firefox-v<version>.zip`.

### Load Unpacked Locally

- **Chrome / Edge / Brave:** Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `apps/extension/dist`.
- **Firefox (140+):** Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on...**, and select `apps/extension/dist-firefox/manifest.json`.

Once loaded, click **Connect with Compdle Web / Google** (syncs via `https://compdle.com`) or sign in with email and password.

### Comparing Against Store Packages

Each GitHub Release (`vX.Y.Z`) is built automatically by GitHub Actions from this exact source with `SHA256SUMS.txt` attached. You can also unpack your installed Chrome Web Store `.crx` or Firefox `.xpi` archive and diff it against `apps/extension/dist/` or `apps/extension/dist-firefox/`.

---

## Community & Support

- **Website:** [compdle.com](https://compdle.com)
- **Support:** [compdle.com/support](https://compdle.com/support) or `support@compdle.com`
- **Discord:** [Join the Compdle Discord](https://discord.gg/fdbmzRMWgU)
- **Reddit:** [r/compdle](https://www.reddit.com/r/compdle/)
- **X / Twitter:** [@compdle](https://x.com/compdle)
- **Security:** See [SECURITY.md](SECURITY.md) for responsible disclosure.

---

## License

MIT License - see [LICENSE](LICENSE).
