import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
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

const WORDLE_HEADER_RE =
  /^Wordle\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6(\*)?/i;
const WORDLE_ROW_RE = /^[🟩🟨🟧🟦⬛⬜]{5}$/u;
const WORDLE_EPOCH = "2021-06-19";
const WORDLE_NOTATION_RE = /^([1-6X])(\*?):([GYOUBW]{5}(?:\/[GYOUBW]{5})*)$/;

const WORDLE_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟧": "O",
  "🟦": "U",
  "⬛": "B",
  "⬜": "W",
};

const WORDLE_SHORTCODE_TO_EMOJI: Record<string, string> = {
  green_square: "🟩",
  yellow_square: "🟨",
  orange_square: "🟧",
  blue_square: "🟦",
  black_large_square: "⬛",
  white_large_square: "⬜",
};

const WORDLE_SHORTCODE_RE =
  /:(green_square|yellow_square|orange_square|blue_square|black_large_square|white_large_square):/gi;

function normalizeWordleRow(line: string): string {
  return stripEmojiVariationSelectors(line).replace(
    WORDLE_SHORTCODE_RE,
    (_, name: string) => WORDLE_SHORTCODE_TO_EMOJI[name.toLowerCase()] ?? "",
  );
}

const ASCII_TO_WORDLE: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  O: "🟧",
  U: "🟦",
  B: "⬛",
  W: "⬜",
};

export const wordleGame: GameDefinition = {
  slug: "wordle",
  name: "Wordle",
  url: "https://www.nytimes.com/games/wordle/index.html",
  accentColor: "#6aaa64",
  icon: "🟩",
  description: "Guess the 5-letter word in 6 tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: WORDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const hardMode = parsed.metadata.hardMode === true ? "*" : "";
    const outcome = parsed.won ? String(parsed.score) : "X";
    const rows = encodeTokenRows(parsed.grid, WORDLE_TO_ASCII);
    return `${outcome}${hardMode}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(WORDLE_NOTATION_RE);
    if (!match) return null;
    const rawAttempts = match[1]!;
    const hardMode = match[2] === "*";
    const grid = decodeTokenRows(match[3]!, ASCII_TO_WORDLE);
    if (!grid) return null;
    return {
      summaryLabel: `${rawAttempts}/6${hardMode ? "*" : ""}`,
      grid,
      metadata: { hardMode },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const headerMatch = lines[0]?.match(WORDLE_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const rawAttempts = headerMatch[2]!.toUpperCase();
    const hardMode = headerMatch[3] === "*";
    const won = rawAttempts !== "X";
    const score = won ? Number.parseInt(rawAttempts, 10) : 7;

    const grid = lines
      .slice(1)
      .map(normalizeWordleRow)
      .filter((line) => WORDLE_ROW_RE.test(line));
    if (grid.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "wordle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(WORDLE_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: `${rawAttempts}/6${hardMode ? "*" : ""}`,
      grid,
      metadata: { hardMode },
    };
    const notation = this.encodeNotation(base);
    if (!WORDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
