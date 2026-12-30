import {
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// Launched early 2022 (approx. March 2022)
const COLORDLE_EPOCH = "2022-03-01";

const COLORDLE_HEADER_RE =
  /^Colordle\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*:\s*\n\s*I\s+got\s+the\s+color\s+in\s+(\d{1,3})!/im;
const COLORDLE_NOTATION_RE = /^cd(\d{1,3})$/;

export const colordleGame: GameDefinition = {
  slug: "colordle",
  name: "Colordle",
  url: "https://colordle.ryantanen.com/",
  accentColor: "#db2777",
  icon: "🎨",
  description:
    "Guess the hidden daily color by name using RGB direction clues and similarity percentages.",
  direction: "lower_better",
  maxScore: 20,
  epochDate: COLORDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const guesses = Math.round(parsed.score);
    if (!Number.isFinite(guesses) || guesses < 1 || guesses > 999) return "";
    return `cd${guesses}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(COLORDLE_NOTATION_RE);
    if (!match) return null;
    const guesses = Number.parseInt(match[1]!, 10);
    if (!Number.isFinite(guesses) || guesses < 1 || guesses > 999) return null;
    return {
      summaryLabel: guesses === 1 ? "1 guess" : `${guesses} guesses`,
      grid: [`🎨 Found in ${guesses}`],
      metadata: { guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const match = text.match(COLORDLE_HEADER_RE);
    if (!match) return null;

    const puzzleNumber = parseFormattedInt(match[1]!);
    const guesses = Number.parseInt(match[2]!, 10);
    if (
      !Number.isFinite(puzzleNumber) ||
      puzzleNumber <= 0 ||
      !Number.isFinite(guesses) ||
      guesses < 1 ||
      guesses > 999
    ) {
      return null;
    }

    const puzzleDate = getPuzzleDateFromEpoch(COLORDLE_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "colordle",
      puzzleNumber,
      puzzleDate,
      score: guesses,
      maxScore: 20,
      won: true,
      summaryLabel: guesses === 1 ? "1 guess" : `${guesses} guesses`,
      grid: [`🎨 Found in ${guesses}`],
      metadata: { guesses },
    };
    const notation = this.encodeNotation(base);
    if (!COLORDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
