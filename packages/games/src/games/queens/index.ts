import {
  decodeDurationNotation,
  encodeDurationNotation,
} from "../../notation.js";
import {
  formatDurationSeconds,
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseDurationSeconds,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const QUEENS_PUZZLE_RE = /\bQueens\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/i;
const QUEENS_TIME_RE =
  /\b(\d+:\d{2}(?::\d{2})?|\d+\s*(?:seconds?|secs?))\b/i;
// LinkedIn Queens #1 launched on 2024-05-01, so puzzle #0 epoch is 2024-04-30
const QUEENS_EPOCH = "2024-04-30";

export const queensGame: GameDefinition = {
  slug: "queens",
  name: "Queens",
  url: "https://www.linkedin.com/games/queens/",
  accentColor: "#a855f7",
  icon: "👑",
  description:
    "Place one crown in every row, column, and color region without any touching.",
  direction: "lower_better",
  maxScore: 600,
  epochDate: QUEENS_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    return encodeDurationNotation(parsed.score);
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    return decodeDurationNotation(notation, version, formatDurationSeconds);
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const puzzleMatch = text.match(QUEENS_PUZZLE_RE);
    if (!puzzleMatch) return null;

    const puzzleNumber = parseFormattedInt(puzzleMatch[1]!);
    const remaining = text.replace(QUEENS_PUZZLE_RE, " ");
    const timeMatch = remaining.match(QUEENS_TIME_RE);
    if (!timeMatch) return null;

    const seconds = parseDurationSeconds(timeMatch[1]!);
    if (seconds === null || !Number.isFinite(seconds)) return null;

    const base: NotationEncodeInput = {
      gameSlug: "queens",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(QUEENS_EPOCH, puzzleNumber),
      score: seconds,
      maxScore: 600,
      won: true,
      summaryLabel: formatDurationSeconds(seconds),
      grid: [],
      metadata: { seconds },
    };

    return {
      ...base,
      notation: this.encodeNotation(base),
      notationVersion: 1,
    };
  },
};
