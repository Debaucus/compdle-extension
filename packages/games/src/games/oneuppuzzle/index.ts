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

// assets/index-2b7x2ili.js: yd = { oneup: "2024-03-21" } => puzzle #0 epoch is 2024-03-20
const ONE_UP_EPOCH = "2024-03-20";

const HEADER_RE = /^I\s+solved\s+One\s+Up\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+in\s+(\d+:\d{2}(?::\d{2})?)\./im;
const NOTATION_RE = /^ou(\d{1,5})$/;

export const oneuppuzzleGame: GameDefinition = {
  slug: "oneuppuzzle",
  name: "One Up Puzzle",
  url: "https://oneuppuzzle.com/",
  accentColor: "#2563eb",
  icon: "1️⃣",
  description:
    "Fill every segmented row and column with consecutive numbers from 1 up: no duplicates per segment.",
  direction: "lower_better",
  maxScore: 3600,
  epochDate: ONE_UP_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const seconds = Math.max(0, Math.min(99999, Math.round(parsed.score)));
    return `ou${seconds}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const seconds = Number.parseInt(m[1]!, 10);
    return {
      summaryLabel: formatDurationSeconds(seconds),
      grid: [],
      metadata: { seconds },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const seconds = parseDurationSeconds(hm[2]!);
    if (seconds === null || seconds < 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "oneuppuzzle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(ONE_UP_EPOCH, puzzleNumber),
      score: seconds,
      maxScore: 3600,
      won: true,
      summaryLabel: formatDurationSeconds(seconds),
      grid: [],
      metadata: { seconds },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
