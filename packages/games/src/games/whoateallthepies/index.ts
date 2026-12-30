import {
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseFormattedInt,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// startDate = 2026-10-07 (#1) -> epoch (#0) is 2026-10-06
const EPOCH = "2026-10-06";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(`^#?WhoAteAllThePies\\s+#?(${NUM})\\s+([1-6X])\\/6\\s*$`, "iu");
const ROW_RE = /^(?:[🟢🟠⚪⚫⬆⬇↗↘↙↖⬅➡]){4,8}$/u;
const NOTATION_RE = /^wap([1-6X]):([GOWBUDLRQEVN]{4,8}(?:\/[GOWBUDLRQEVN]{4,8})*)$/;

const TO_ASCII: Record<string, string> = {
  "🟢": "G", "🟠": "O", "⚪": "W", "⚫": "B",
  "⬆": "U", "⬇": "D", "⬅": "L", "➡": "R",
  "↗": "Q", "↘": "E", "↙": "V", "↖": "N",
};
const FROM_ASCII: Record<string, string> = {
  G: "🟢", O: "🟠", W: "⚪", B: "⚫",
  U: "⬆️", D: "⬇️", L: "⬅️", R: "➡️",
  Q: "↗️", E: "↘️", V: "↙️", N: "↖️",
};

export const whoateallthepiesGame: GameDefinition = {
  slug: "whoateallthepies",
  name: "Who Ate All the Pies?",
  url: "https://playfootball.games/who-ate-all-the-pies/",
  accentColor: "#e11d48",
  icon: "🥧",
  description:
    "Guess the football club from a pie chart of its badge colours and geographic clues.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const out = parsed.won ? String(Math.round(parsed.score)) : "X";
    const rows = (parsed.grid ?? []).map((r) =>
      [...stripEmojiVariationSelectors(r)].map((ch) => TO_ASCII[ch] ?? "").join(""),
    );
    if (rows.length === 0 || rows.some((r) => r.length < 4)) return "";
    return `wap${out}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const grid = m[2]!.split("/").map((r) => [...r].map((ch) => FROM_ASCII[ch] ?? "⚪").join(""));
    return {
      summaryLabel: `${m[1]}/6`,
      grid,
      metadata: {},
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const rawAttempts = hm[2]!.toUpperCase();
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    const grid = lines
      .slice(1)
      .map(stripEmojiVariationSelectors)
      .filter((l) => ROW_RE.test(l))
      .map((l) => [...l].map((ch) => FROM_ASCII[TO_ASCII[ch] ?? ""] ?? ch).join(""));
    if (grid.length === 0) return null;

    const won = rawAttempts !== "X";
    const score = won ? Number.parseInt(rawAttempts, 10) : 7;
    const base: NotationEncodeInput = {
      gameSlug: "whoateallthepies",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: `${rawAttempts}/6`,
      grid,
      metadata: {},
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
