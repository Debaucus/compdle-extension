import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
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

const PINPOINT_PUZZLE_RE = /\bPinpoint\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/i;
const PINPOINT_RATIO_RE = /\b([1-5X])\/5\b/i;
const PINPOINT_GUESSES_RE = /\bin\s+([1-5])\s+guess(?:es)?\b/i;
const PINPOINT_ROW_RE = /^[🟦🟩🟨🟧🟥⬜⬛📌]{5}$/u;
const PINPOINT_NOTATION_RE = /^([1-5X]):([BGYORWKP]{5})$/;
// LinkedIn Pinpoint #1 launched on 2024-05-01, so puzzle #0 epoch is 2024-04-30
const PINPOINT_EPOCH = "2024-04-30";

const PINPOINT_TO_ASCII: Record<string, string> = {
  "🟦": "B",
  "🟩": "G",
  "🟨": "Y",
  "🟧": "O",
  "🟥": "R",
  "⬜": "W",
  "⬛": "K",
  "📌": "P",
};

const ASCII_TO_PINPOINT: Record<string, string> = {
  B: "🟦",
  G: "🟩",
  Y: "🟨",
  O: "🟧",
  R: "🟥",
  W: "⬜",
  K: "⬛",
  P: "📌",
};

function sanitizePinpointRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

export const pinpointGame: GameDefinition = {
  slug: "pinpoint",
  name: "Pinpoint",
  url: "https://www.linkedin.com/games/pinpoint/",
  accentColor: "#3b82f6",
  icon: "📌",
  description:
    "Guess the common category connecting 5 words using as few revealed clues as possible.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: PINPOINT_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawRow = parsed.grid[0];
    if (!rawRow) return "";
    const outcome = parsed.won ? String(parsed.score) : "X";
    const rowAscii = encodeTokenRows(
      [sanitizePinpointRow(rawRow)],
      PINPOINT_TO_ASCII,
    );
    return `${outcome}:${rowAscii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(PINPOINT_NOTATION_RE);
    if (!match) return null;

    const rawAttempts = match[1]!;
    const attempts =
      rawAttempts !== "X" ? Number.parseInt(rawAttempts, 10) : 5;
    const grid = decodeTokenRows(match[2]!, ASCII_TO_PINPOINT);
    if (!grid) return null;

    return {
      summaryLabel: `${rawAttempts}/5`,
      grid,
      metadata: { attempts },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const puzzleMatch = text.match(PINPOINT_PUZZLE_RE);
    if (!puzzleMatch) return null;

    const puzzleNumber = parseFormattedInt(puzzleMatch[1]!);
    const remaining = text.replace(PINPOINT_PUZZLE_RE, " ");
    const ratioMatch = remaining.match(PINPOINT_RATIO_RE);
    const guessesMatch = ratioMatch
      ? null
      : remaining.match(PINPOINT_GUESSES_RE);

    const rawAttempts = (ratioMatch?.[1] ?? guessesMatch?.[1])?.toUpperCase();
    if (!rawAttempts) return null;

    const won = rawAttempts !== "X";
    const score = won ? Number.parseInt(rawAttempts, 10) : 6;
    const attempts = won ? score : 5;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const explicitRow = lines
      .map(sanitizePinpointRow)
      .find((line) => PINPOINT_ROW_RE.test(line));
    const synthesizedRow = won
      ? `${"🟦".repeat(score)}${"⬜".repeat(5 - score)}`
      : "🟥🟥🟥🟥🟥";
    const grid = [explicitRow ?? synthesizedRow];

    const base: NotationEncodeInput = {
      gameSlug: "pinpoint",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(PINPOINT_EPOCH, puzzleNumber),
      score,
      maxScore: 5,
      won,
      summaryLabel: `${rawAttempts}/5`,
      grid,
      metadata: { attempts },
    };
    const notation = this.encodeNotation(base);
    if (!PINPOINT_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
