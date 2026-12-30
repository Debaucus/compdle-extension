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

// Big 4 startDate = 2026-08-21 (#1) -> epoch (#0) is 2026-08-20
const EPOCH = "2026-08-20";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(
  `^(?:([^\\n]+?)\\s+)?Who\\s+Are\\s+Ya\\s+#?(${NUM})\\s+([1-8X])\\/8(\\*)?\\s*$`,
  "iu",
);
const ROW_RE = /^(?:🟩|🟧|🟨|🟥|⬜|⬛|⬆|⬇|⬅|➡){4,8}$/u;
const NOTATION_RE = /^way([1-8X])(\*?):([GOYRWBUDLE]{4,8}(?:\/[GOYRWBUDLE]{4,8})*)$/;

const TO_ASCII: Record<string, string> = {
  "🟩": "G", "🟧": "O", "🟨": "Y", "🟥": "R", "⬜": "W", "⬛": "B",
  "⬆": "U", "⬇": "D", "⬅": "L", "➡": "E",
};
const FROM_ASCII: Record<string, string> = {
  G: "🟩", O: "🟧", Y: "🟨", R: "🟥", W: "⬜", B: "⬛",
  U: "⬆️", D: "⬇️", L: "⬅️", E: "➡️",
};

export const whoareyaGame: GameDefinition = {
  slug: "whoareya",
  name: "Who Are Ya?",
  url: "https://playfootball.games/who-are-ya/big-4/",
  accentColor: "#3b82f6",
  icon: "🕵️",
  description:
    "Guess the mystery footballer from a blurred photo and progressive club, nation, position, and age clues.",
  direction: "lower_better",
  maxScore: 8,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const hard = parsed.metadata?.hardMode === true ? "*" : "";
    const out = parsed.won ? String(Math.round(parsed.score)) : "X";
    const rows = (parsed.grid ?? []).map((r) =>
      [...stripEmojiVariationSelectors(r)].map((ch) => TO_ASCII[ch] ?? "").join(""),
    );
    if (rows.length === 0 || rows.some((r) => r.length < 4)) return "";
    return `way${out}${hard}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const hardMode = m[2] === "*";
    const grid = m[3]!.split("/").map((r) =>
      [...r].map((ch) => FROM_ASCII[ch] ?? "⬜").join(""),
    );
    return {
      summaryLabel: `${m[1]}/8${hardMode ? "*" : ""}`,
      grid,
      metadata: { hardMode },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const league = hm[1]?.trim() || undefined;
    const puzzleNumber = parseFormattedInt(hm[2]!);
    const rawAttempts = hm[3]!.toUpperCase();
    const hardMode = hm[4] === "*";
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    const grid = lines
      .slice(1)
      .map(stripEmojiVariationSelectors)
      .filter((l) => ROW_RE.test(l))
      .map((l) => [...l].map((ch) => FROM_ASCII[TO_ASCII[ch] ?? ""] ?? ch).join(""));
    if (grid.length === 0) return null;

    const won = rawAttempts !== "X";
    const score = won ? Number.parseInt(rawAttempts, 10) : 9;
    const base: NotationEncodeInput = {
      gameSlug: "whoareya",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 8,
      won,
      summaryLabel: `${rawAttempts}/8${hardMode ? "*" : ""}`,
      grid,
      metadata: { hardMode, ...(league ? { league } : {}) },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
