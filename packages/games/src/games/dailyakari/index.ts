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

// main-X7IKOUTI.js references epoch 2025-01-06
const DAILY_AKARI_EPOCH = "2025-01-06";

const HEADER_RE = /^Daily\s+Akari\s+😊\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/imu;
const TIME_RE = /🕓\s*(\d+:\d{2}(?::\d{2})?)/u;
const ACC_RE = /(?:💯|🌟|🎯)\s*(\d{1,3}%)/u;
const NOTATION_RE = /^da(\d{1,5})(?::a(\d{1,3}))?$/;

export const dailyakariGame: GameDefinition = {
  slug: "dailyakari",
  name: "Daily Akari",
  url: "https://dailyakari.com/",
  accentColor: "#f59e0b",
  icon: "💡",
  description:
    "Place light bulbs on a daily grid so every white cell is lit without any two bulbs illuminating each other.",
  direction: "lower_better",
  maxScore: 3600,
  epochDate: DAILY_AKARI_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const seconds = Math.max(0, Math.min(99999, Math.round(parsed.score)));
    const acc = typeof parsed.metadata?.accuracy === "number"
      ? Math.max(0, Math.min(100, Math.round(parsed.metadata.accuracy)))
      : null;
    return acc !== null ? `da${seconds}:a${acc}` : `da${seconds}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const seconds = Number.parseInt(m[1]!, 10);
    const accuracy = m[2] !== undefined ? Number.parseInt(m[2], 10) : null;
    const timeStr = formatDurationSeconds(seconds);
    const label = accuracy !== null ? `${timeStr} (${accuracy}%)` : timeStr;
    return {
      summaryLabel: label,
      grid: accuracy !== null ? [`${accuracy === 100 ? "🌟" : "🎯"} ${accuracy}%  🕓 ${timeStr}`] : [`✅ Solved  🕓 ${timeStr}`],
      metadata: accuracy !== null ? { seconds, accuracy } : { seconds },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const tm = text.match(TIME_RE);
    if (!hm || !tm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const seconds = parseDurationSeconds(tm[1]!);
    if (seconds === null || seconds < 0) return null;

    const am = text.match(ACC_RE);
    const accuracy = am ? Number.parseInt(am[1]!, 10) : null;
    const timeStr = formatDurationSeconds(seconds);
    const label = accuracy !== null ? `${timeStr} (${accuracy}%)` : timeStr;
    const grid = accuracy !== null
      ? [`${accuracy === 100 ? "🌟" : "🎯"} ${accuracy}%  🕓 ${timeStr}`]
      : [`✅ Solved  🕓 ${timeStr}`];

    const base: NotationEncodeInput = {
      gameSlug: "dailyakari",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(DAILY_AKARI_EPOCH, puzzleNumber),
      score: seconds,
      maxScore: 3600,
      won: true,
      summaryLabel: label,
      grid,
      metadata: accuracy !== null ? { seconds, accuracy } : { seconds },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
