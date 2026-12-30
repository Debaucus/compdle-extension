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

// js/app.js: Puzzle #1 is 7 Oct 2026 => puzzle #0 epoch is 2026-10-06
const PLATEDLE_EPOCH = "2026-10-06";

const HEADER_RE = /^Platedle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+🚘\s+([1-6X])\/6(\s+\+1)?(?=\s|$)/im;
const ROW_RE = /^((?:✅|🟥|🟧|🟨|🟦|⬜|➕)+)\s*$/mu;
const NOTATION_RE = /^pl([1-6X])(e?):([GROYBW+]+)$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "✅": "G",
  "🟥": "R",
  "🟧": "O",
  "🟨": "Y",
  "🟦": "B",
  "⬜": "W",
  "➕": "+",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "✅",
  R: "🟥",
  O: "🟧",
  Y: "🟨",
  B: "🟦",
  W: "⬜",
  "+": "➕",
};

export const platedleGame: GameDefinition = {
  slug: "platedle",
  name: "Platedle",
  url: "https://platedle.day/",
  accentColor: "#f59e0b",
  icon: "🚘",
  description:
    "Guess the daily US state from its license plate with the state name taped over, in six tries: by Faven Games.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: PLATEDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = [...(parsed.grid[0] ?? "")].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (!ascii) return "";
    const extra = parsed.metadata?.extra === true ? "e" : "";
    const tag = parsed.won ? String(Math.max(1, Math.min(6, Math.round(parsed.score)))) : "X";
    return `pl${tag}${extra}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const extra = m[2] === "e";
    const ascii = m[3]!;
    const emoji = [...ascii].map((c) => ASCII_TO_EMOJI[c] ?? "").join("");
    const guesses = won ? Number.parseInt(m[1]!, 10) : 7;
    return {
      summaryLabel: won ? `${guesses}/6` : extra ? "X/6 +1" : "X/6",
      grid: [emoji],
      metadata: { guesses, extra },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = stripEmojiVariationSelectors(text).match(ROW_RE);
    if (!hm || !rm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    const extra = Boolean(hm[3]);
    const won = hm[2] !== "X" && !extra;
    const score = won ? Number.parseInt(hm[2]!, 10) : 7;
    const row = rm[1]!;
    const ascii = [...row].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (!ascii) return null;

    const base: NotationEncodeInput = {
      gameSlug: "platedle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(PLATEDLE_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${score}/6` : extra ? "X/6 +1" : "X/6",
      grid: [row],
      metadata: { guesses: score, extra },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
