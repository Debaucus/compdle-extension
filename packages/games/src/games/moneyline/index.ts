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

// Domain/platform launched 2026-01-30, so puzzle #0 epoch is 2026-01-29
const MONEYLINE_EPOCH = "2026-01-29";

const HEADER_RE = /^(?:💸\s*)?Moneyline\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/imu;
const SCORE_RE = /^((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*\/\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/m;
const ROW_RE = /^((?:🟩|🟥){4,12})\s*$/mu;
const NOTATION_RE = /^ml(\d{1,5})\/(\d{1,5}):([GR]{4,12})$/;

const EMOJI_TO_ASCII: Record<string, string> = { "🟩": "G", "🟥": "R" };
const ASCII_TO_EMOJI: Record<string, string> = { G: "🟩", R: "🟥" };

export const moneylineGame: GameDefinition = {
  slug: "moneyline",
  name: "Moneyline",
  url: "https://www.fromthethink.com/moneyline",
  accentColor: "#16a34a",
  icon: "💸",
  description:
    "Make 8 daily over/under trivia calls with streak bonuses to maximize your score out of 1,000.",
  direction: "higher_better",
  maxScore: 1000,
  epochDate: MONEYLINE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.round(parsed.score);
    const maxScore = Math.round(parsed.maxScore || 1000);
    const ascii = [...(parsed.grid[0] ?? "")].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (!ascii || !Number.isFinite(score) || score < 0 || score > maxScore || maxScore <= 0) {
      return "";
    }
    return `ml${score}/${maxScore}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const maxScore = Number.parseInt(m[2]!, 10);
    const emoji = [...m[3]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    if (!emoji || !Number.isFinite(score) || maxScore <= 0) return null;
    return {
      summaryLabel: `${score}/${maxScore}`,
      grid: [emoji],
      metadata: { score, maxScore },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(SCORE_RE);
    const rm = text.match(ROW_RE);
    if (!hm || !sm || !rm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    const score = parseFormattedInt(sm[1]!);
    const maxScore = parseFormattedInt(sm[2]!);
    const emojiRow = rm[1]!;
    if (
      !Number.isFinite(puzzleNumber) ||
      puzzleNumber <= 0 ||
      !Number.isFinite(score) ||
      !Number.isFinite(maxScore) ||
      maxScore <= 0 ||
      score < 0 ||
      score > maxScore
    ) {
      return null;
    }

    const base: NotationEncodeInput = {
      gameSlug: "moneyline",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(MONEYLINE_EPOCH, puzzleNumber),
      score,
      maxScore,
      won: true,
      summaryLabel: `${score}/${maxScore}`,
      grid: [emojiRow],
      metadata: { score, maxScore },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
