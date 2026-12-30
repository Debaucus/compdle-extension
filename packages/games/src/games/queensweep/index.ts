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

// assets/index-DFxpw_Sa.js references 2026-01-31 as epoch
const QUEENSWEEP_EPOCH = "2026-01-31";

const HEADER_RE = /^(?:Perfect!|Excellent!|Great!|Victory!)\s+QueenSweep\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const TIME_RE = /⏱️?\s*(\d+:\d{2}(?::\d{2})?)/u;
const MISTAKE_RE = /❌\s*(\d+)\s+mistake(?:s)?/iu;
const URL_DATE_RE = /playqueensweep\.com\/s\/\d+-\d+-\d+-(\d{4}-\d{2}-\d{2})/i;
const NOTATION_RE = /^qs(\d{1,5})m(\d{1,3})$/;

function ratingFor(mistakes: number): string {
  if (mistakes === 0) return "Perfect!";
  if (mistakes <= 2) return "Excellent!";
  if (mistakes <= 5) return "Great!";
  return "Victory!";
}

export const queensweepGame: GameDefinition = {
  slug: "queensweep",
  name: "QueenSweep",
  url: "https://playqueensweep.com/",
  accentColor: "#9333ea",
  icon: "👑",
  description:
    "Place queens across daily colored regions using Minesweeper-inspired clues: zero mistakes earns Perfect.",
  direction: "lower_better",
  maxScore: 3600,
  epochDate: QUEENSWEEP_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const seconds = Math.max(0, Math.min(99999, Math.round(parsed.score)));
    const mistakes = Math.max(0, Math.min(999, Math.round(Number(parsed.metadata?.mistakes ?? 0))));
    return `qs${seconds}m${mistakes}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const seconds = Number.parseInt(m[1]!, 10);
    const mistakes = Number.parseInt(m[2]!, 10);
    const timeStr = formatDurationSeconds(seconds);
    return {
      summaryLabel: `${timeStr} (${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"})`,
      grid: [],
      metadata: { seconds, mistakes },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const tm = text.match(TIME_RE);
    const mm = text.match(MISTAKE_RE);
    if (!hm || !tm || !mm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const seconds = parseDurationSeconds(tm[1]!);
    const mistakes = Number.parseInt(mm[1]!, 10);
    if (seconds === null || seconds < 0 || !Number.isFinite(mistakes) || mistakes < 0) return null;

    const udm = text.match(URL_DATE_RE);
    const puzzleDate = udm ? udm[1]! : getPuzzleDateFromEpoch(QUEENSWEEP_EPOCH, puzzleNumber);
    const timeStr = formatDurationSeconds(seconds);

    const base: NotationEncodeInput = {
      gameSlug: "queensweep",
      puzzleNumber,
      puzzleDate,
      score: seconds,
      maxScore: 3600,
      won: true,
      summaryLabel: `${timeStr} (${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"})`,
      grid: [],
      metadata: { seconds, mistakes, rating: ratingFor(mistakes) },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
