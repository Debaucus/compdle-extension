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

const TANGO_PUZZLE_RE = /\bTango\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/i;
const TANGO_TIME_RE =
  /\b(\d+:\d{2}(?::\d{2})?|\d+\s*(?:seconds?|secs?))\b/i;
// LinkedIn Tango #1 launched on 2024-10-08, so puzzle #0 epoch is 2024-10-07
const TANGO_EPOCH = "2024-10-07";

export const tangoGame: GameDefinition = {
  slug: "tango",
  name: "Tango",
  url: "https://www.linkedin.com/games/tango/",
  accentColor: "#f59e0b",
  icon: "☀️",
  description:
    "Fill the grid with suns and moons using balance and adjacency clues.",
  direction: "lower_better",
  maxScore: 600,
  epochDate: TANGO_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    return encodeDurationNotation(parsed.score);
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    return decodeDurationNotation(notation, version, formatDurationSeconds);
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const puzzleMatch = text.match(TANGO_PUZZLE_RE);
    if (!puzzleMatch) return null;

    const puzzleNumber = parseFormattedInt(puzzleMatch[1]!);
    const remaining = text.replace(TANGO_PUZZLE_RE, " ");
    const timeMatch = remaining.match(TANGO_TIME_RE);
    if (!timeMatch) return null;

    const seconds = parseDurationSeconds(timeMatch[1]!);
    if (seconds === null || !Number.isFinite(seconds)) return null;

    const base: NotationEncodeInput = {
      gameSlug: "tango",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(TANGO_EPOCH, puzzleNumber),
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
