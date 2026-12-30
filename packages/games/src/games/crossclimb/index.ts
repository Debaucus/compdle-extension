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

const CROSSCLIMB_PUZZLE_RE = /\bCrossclimb\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/i;
const CROSSCLIMB_TIME_RE =
  /\b(\d+:\d{2}(?::\d{2})?|\d+\s*(?:seconds?|secs?))\b/i;
// LinkedIn Crossclimb #1 launched on 2024-05-01, so puzzle #0 epoch is 2024-04-30
const CROSSCLIMB_EPOCH = "2024-04-30";

export const crossclimbGame: GameDefinition = {
  slug: "crossclimb",
  name: "Crossclimb",
  url: "https://www.linkedin.com/games/crossclimb/",
  accentColor: "#0ea5e9",
  icon: "🪜",
  description:
    "Solve trivia clues and arrange the answers into a one-letter-change word ladder.",
  direction: "lower_better",
  maxScore: 600,
  epochDate: CROSSCLIMB_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    return encodeDurationNotation(parsed.score);
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    return decodeDurationNotation(notation, version, formatDurationSeconds);
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const puzzleMatch = text.match(CROSSCLIMB_PUZZLE_RE);
    if (!puzzleMatch) return null;

    const puzzleNumber = parseFormattedInt(puzzleMatch[1]!);
    const remaining = text.replace(CROSSCLIMB_PUZZLE_RE, " ");
    const timeMatch = remaining.match(CROSSCLIMB_TIME_RE);
    if (!timeMatch) return null;

    const seconds = parseDurationSeconds(timeMatch[1]!);
    if (seconds === null || !Number.isFinite(seconds)) return null;

    const base: NotationEncodeInput = {
      gameSlug: "crossclimb",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(CROSSCLIMB_EPOCH, puzzleNumber),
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
