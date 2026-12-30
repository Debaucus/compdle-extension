# Compdle Browser Extension

Manifest V3 browser extension for **Chromium** (Chrome, Edge, Brave, Arc) and **Firefox** (140+).

## Build

```bash
pnpm --filter @compdle/extension build          # Builds both dist/ (Chrome) and dist-firefox/ (Firefox)
pnpm --filter @compdle/extension build:chrome   # Builds dist/ only
pnpm --filter @compdle/extension build:firefox  # Builds dist-firefox/ only
```

## Package for Store Submission

```bash
pnpm --filter @compdle/extension run pack       # Builds and zips both Chrome and Firefox archives (`run` is required so pnpm doesn't invoke built-in `pnpm pack`)
pnpm --filter @compdle/extension pack:chrome    # Outputs release/compdle-chrome-v<version>.zip
pnpm --filter @compdle/extension pack:firefox   # Outputs release/compdle-firefox-v<version>.zip
pnpm --filter @compdle/extension pack:source    # Outputs minimal release/compdle-firefox-source-v<version>.zip for AMO review
```

Archives are written to `apps/extension/release/` with `manifest.json` at the root and POSIX forward-slash entry paths (required by Mozilla AMO).

## Clipboard & Privacy Model

- **No `clipboardRead` permission:** The extension never reads or polls existing clipboard contents.
- **Write-only, gesture-gated capture:** On supported puzzle sites, `game-hook.js` intercepts `navigator.clipboard.writeText`, `navigator.share`, and `copy` events only within 2.5 seconds of a trusted user gesture.
- **Form-input exclusions:** The `copy` fallback ignores `<input>` elements (including password fields), `contentEditable` elements, and writable `<textarea>` fields, and never reads `activeElement.value`.
- **Local matching & trimming:** Non-matching text is dropped before leaving the page. Only matched puzzle blocks (`extractShareTextMatches`) are stored locally or sent to `https://api.compdle.com/v1/scores`.
- **User control (`autoCapture`):** Users can disable **Auto-detect Share buttons** in extension settings to stop all page interception and use the popup's Manual paste fallback only.
- **Minimal `host_permissions`:** Restricted to `https://compdle.com/*` and `https://api.compdle.com/*`.

## Load Unpacked

### Chrome / Edge / Brave
1. Open `chrome://extensions` (or `edge://extensions`) and enable **Developer mode**.
2. Click **Load unpacked** and select `apps/extension/dist`.

### Firefox (140+)
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...** and select `apps/extension/dist-firefox/manifest.json`.
3. If Firefox prompts for optional site permissions, grant access on Compdle and your puzzle sites via the toolbar Extensions menu so automatic Share capture can run on game pages.
