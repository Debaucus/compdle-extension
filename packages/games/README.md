# `@compdle/games` — Parser Guide & Lessons Learned

This package owns share-text parsing, FEN-style notation encoding/decoding, native share reconstruction, and multi-game extraction for all Compdle games.

Before adding or updating a game parser, follow the guidelines below — every rule comes from real bugs caught across the 207+ existing games.

---

## 1. Reuse Shared Helpers in `src/normalize.ts`

Do not re-implement whitespace cleanup, number parsing, month lookup, or variation-selector stripping inside individual game files. Import from `../../normalize.js`:

| Helper | Purpose |
| --- | --- |
| `normalizeShareText(raw)` | NFC normalization, line-ending cleanup, Unicode space collapsing (keeps `\u3000` for `pokegrid`), zero-width & RTL/bidi control removal, fullwidth ASCII & localized digit conversion (`0-9`, Arabic-Indic, Extended Arabic-Indic, Devanagari, Bengali, Thai), and Arabic/fullwidth `,`/`.` punctuation. |
| `parseFormattedInt(str)` | Parses integers with locale thousands separators (`,`, `.`, `'`, `’`, spaces, `\u00a0`, `\u2002-\u200a`, `\u202f`, `\u205f`). |
| `normalizeFormattedDecimalString(str)` | Converts locale thousands/decimal strings (`1.234,50`, `1 234,5`, `3.00`) to ASCII with `.` decimal **while preserving exact trailing zeros**. |
| `parseFormattedFloat(str)` | Same normalization, returned as a `number`. |
| `parseDateFromText(text)` | Parses `YYYY-MM-DD`, CJK `YYYY年M月D日`, Korean `YYYY년 M월 D일`, `MM/DD/YYYY`, unambiguous `DD/MM/YYYY`, `DD.MM.YYYY`, Vietnamese `DD tháng MM, YYYY`, `Month DD, YYYY`, and `DD Month YYYY` across all 21 supported UI languages. |
| `parseLocalizedMonthNumber(name)` | Maps a localized month name or abbreviation (1–12) across all 21 supported UI languages (including genitive Slavic forms and Vietnamese `tháng N`). |
| `resolveLocalizedMonthDay(month, day, fallbackDate?)` | Resolves a yearless localized month + day against the most recent matching date on or before `fallbackDate`. |
| `stripEmojiVariationSelectors(text)` | Strips `\uFE0F` (VS16) before matching emoji grid rows. |

> **Why not `.normalize("NFKC")`?** Running `NFKC` on the whole share text can mutate emojis, symbols, and superscripts. Use `NFC` (already in `normalizeShareText`) and convert specific digit/letter ranges explicitly.

---

## 2. International Number Formatting

### Never use `[\d,]+` or `.replace(/,/g, "")`
As games pass `#1,000` (97+ games in Compdle already have, and `wordle`/`mini`/`crossword`/`chesscomdaily` are past `#2,000`), users in non-US locales share numbers like:
- `2 015` / `2\u00a0015` / `2\u202f015` (FR, SV, FI, PL, RU, CS, EN-ZA)
- `2.015` (DE, ES, NL, IT, PT)
- `2'015` / `2’015` (CH)
- `٢٠١٥`, `২০১৫`, `๒๐๑๕`, `２０１５` (AR, BN, TH, fullwidth — already mapped to ASCII by `normalizeShareText`)

Use strict **non-capturing** thousands grouping so capture indices never shift:

```ts
(?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+)
```

- Always use `parseFormattedInt(match[n]!)` for puzzle numbers and integer scores — never raw `Number.parseInt(match[n]!, 10)`.
- Update hardcoded literal denominators too (e.g. `50[,.'’ ]?000`, `15[,.'’ ]?000`, `7[,.'’ ]?000` — not `50,?000`).

### Watch for adjacent-number collisions
If a puzzle number can be immediately followed by whitespace and a 3-digit score/depth (like `Krillion #125 400m`), a naive space-allowing grouping regex will swallow `400` into the puzzle number. Guard with a negative lookahead before unit tokens:

```ts
(?:\d{1,3}(?:[,.'’]\d{3})+|\d{1,3}(?: \d{3})+(?!\s*(?:m|meters?|pts?|points?|\/)\b)|\d+)
```

### Preserve trailing zeros in decimal notations
For decimal values stored in FEN-style notation strings (like `Fermi`'s `3.00×` or `TimeGuessr`'s `3.0mi`), use `normalizeFormattedDecimalString(raw)` — **not** `String(parseFormattedFloat(raw))`, which strips trailing zeros and breaks notation round-trips.

### Decimal comma support
Allow `(?:[.,]\d+)` (or `[\d,. '’]+` fed to `normalizeFormattedDecimalString`/`parseFormattedFloat`) on decimal scores, times, percentages, and distances. Replace `,` with `.` before calling `Number.parseFloat`.

---

## 3. Dates, Months & Non-ASCII Letters

- **Never hardcode English month arrays or `[A-Za-z]+` / `[A-Z][a-z]{2}`** in header/date regexes. Use `parseDateFromText`, `parseLocalizedMonthNumber`, or `resolveLocalizedMonthDay` with `[\p{L}\p{M}]+\.?` and the `u` flag (`/imu`).
- **Never wrap non-ASCII letters in `\b`.** JavaScript `\b` only treats ASCII `[A-Za-z0-9_]` as word characters, so `\b` silently fails on Cyrillic, Arabic, Hindi, Bengali, and Thai month names. Use `(?:^|[^\p{L}\p{M}])` and `(?![\p{L}\d])` instead.
- **Keep `summaryLabel` and `formatNativeShareText` output canonical (`"en-US"`).** Output localization belongs in the web app, so round-tripping through `nativeShare.ts` stays deterministic.
- **Thai Buddhist Era (BE) years** (e.g. `2569` → `2026`) are intentionally left out of scope unless a game specifically requires them.

---

## 4. Emoji Variation Selectors (`\uFE0F`)

iOS, macOS, WhatsApp, Slack, and Android frequently append `\uFE0F` (VS16) to `⬜`, `⬛`, and other emojis. Without stripping it, `"⬜\uFE0F"` fails `/^[🟩🟨⬛⬜]{5}$/u`.

- Call `stripEmojiVariationSelectors(line)` (or `stripEmojiVariationSelectors(text)`) **before** matching emoji row regexes.
- Do **not** strip `\uFE0F` globally inside `normalizeShareText`, because some games preserve `\uFE0F` in non-grid tokens (e.g., keycaps `1️⃣` or arrows `⬆️`).
- **Windows / PowerShell testing gotcha:** Inline emoji literals passed through PowerShell pipes can silently drop `\uFE0F`. Always write explicit escape sequences (`"\u2B1C\uFE0F"`, `"\u2B1B\uFE0F"`) in unit tests.

---

## 5. Discord Shortcodes & Colorblind / High-Contrast Modes

- **Discord shortcodes:** If a game exists as a Discord Activity or is commonly shared via Discord bots (e.g., `wordle`, `21dle`), normalize `:shortcode:` tokens case-insensitively to canonical Unicode emojis before row regex validation (e.g., `:white_large_square:` → `⬜`, `:black_large_square:` → `⬛`, `:green_square:` → `🟩`, `:yellow_square:` → `🟨`, `:orange_square:` → `🟧`, `:blue_square:` → `🟦`).
- **High-contrast / colorblind modes:** Check whether the game offers an alternate share palette (e.g., NYT Wordle's `🟧`/`🟦` mode). Support it and preserve the distinct tiles in notation using backward-compatible ASCII codes (e.g., `O`/`U` alongside `[GYBW]`) rather than rejecting them or losing information.
- **Optional `#` and markdown wrappers:** Consider allowing `#?` before puzzle numbers when players commonly add it (e.g., `Wordle #2015 4/6`). Note that `parseShareText` requires anchored headers (`^`), whereas `extractShareTextMatches` splits on `HEADER_SPLIT_RE` (which can strip leading markdown like `**`).

---

## 6. Regex Flags, Registry & Compatibility

- **Always include `/i`** on header/title regexes (we caught `packle` missing it).
- **Always include `/u`** when using `\p{L}`, `\p{M}`, or astral emojis in regexes.
- **Keep `HEADER_SPLIT_RE` in `src/registry.ts` in sync** with every new game's header pattern — use the same thousands-grouping pattern, Unicode month pattern (`[\p{L}\p{M}]+\.?`), optional `#?`, and unit-boundary lookaheads.
- **Keep cross-game guards in `src/registry.ts` in sync.** When adding alternate tile colors or VS16 handling to a game, check filters like the orphan-`krillion` row guard so rows aren't misattributed during multi-game pastes.
- **Keep `notationVersion: 1`** for backward-compatible notation extensions (e.g., extending `[GYBW]` to `[GYOUBW]` leaves all existing stored notations valid).
- **Watch duplicate object keys** in lookup maps (e.g., `MONTH_NAMES` sharing words like `oktober` across German and Indonesian). `tsc --noEmit` catches these (`TS1117`).

---

## 7. New-Game Checklist

- [ ] Uses `normalizeShareText` at the start of `parse()`.
- [ ] Puzzle numbers & integer scores use `(?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+)` + `parseFormattedInt`.
- [ ] Adjacent space-separated numbers guarded with negative lookahead if a 3-digit score/unit can follow.
- [ ] Hardcoded denominators (`15,000`, `50,000`, etc.) accept `[,.'’ ]?`.
- [ ] Decimal values accept `[.,]` and preserve trailing zeros via `normalizeFormattedDecimalString`.
- [ ] Dates/months use `parseDateFromText`, `parseLocalizedMonthNumber`, or `resolveLocalizedMonthDay` with `[\p{L}\p{M}]+\.?` (no English-only arrays, no `\b` on non-ASCII letters).
- [ ] Emoji rows strip `\uFE0F` via `stripEmojiVariationSelectors` before regex matching.
- [ ] High-contrast / colorblind palette and Discord `:shortcode:` variants checked (especially for Discord Activities).
- [ ] Header regex includes `/i` (and `/u` for Unicode escapes/astral emojis).
- [ ] Matching branch added to `HEADER_SPLIT_RE` in `src/registry.ts`.
- [ ] Tests cover: standard share, loss/edge mode, locale thousands separators (space, `\u00a0`, `\u202f`, `.`, `'`), decimal comma if applicable, explicit `"\u2B1C\uFE0F"`/`"\u2B1B\uFE0F"` if using square emojis, notation round-trip, and `nativeShare` round-trip.

---

## Verification

Run after adding or updating any game parser:

```bash
pnpm --filter @compdle/games test
pnpm --filter @compdle/games typecheck
pnpm --filter @compdle/games build
```
