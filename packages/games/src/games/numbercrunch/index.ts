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

// numbercrunch.fun/game.js: daysSinceEpoch(2026, 1, 21) -> #1 = 2026-01-21 (America/New_York)
const EPOCH = "2026-01-20";

const HEADER_RE = /^Number\s+Crunch\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const PERFECT_RE = /^((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+moves?\s*-\s*Perfect\s+clear!(?:\s*✨)?\s*$/imu;
const PARTIAL_RE =
  /^Score:\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+\(((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+moves?\s*\+\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+remaining\)\s*$/im;
const NOTATION_RE = /^ncr(\d+)(?:p|:(\d+)r(\d+))$/;

export const numbercrunchGame: GameDefinition = {
  slug: "numbercrunch",
  name: "Number Crunch",
  url: "https://numbercrunch.fun/",
  accentColor: "#0ea5e9",
  icon: "🔢",
  description:
    "Combine and clear numbers on the daily grid in as few moves as possible.",
  direction: "lower_better",
  maxScore: 50,
  epochDate: EPOCH,
  resetUtcHour: 5,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.round(parsed.score);
    if (!Number.isFinite(score) || score < 1) return "";
    if (parsed.metadata?.perfect === true) return `ncr${score}p`;
    const baseMoves = Math.round(Number(parsed.metadata?.baseMoves ?? score));
    const remaining = Math.round(Number(parsed.metadata?.remaining ?? 0));
    if (remaining > 0) return `ncr${score}:${baseMoves}r${remaining}`;
    return `ncr${score}p`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    if (!m[2]) {
      return {
        summaryLabel: `${score} moves`,
        grid: [`${score} moves - Perfect clear! ✨`],
        metadata: { won: true, perfect: true, baseMoves: score, remaining: 0 },
      };
    }
    const baseMoves = Number.parseInt(m[2]!, 10);
    const remaining = Number.parseInt(m[3]!, 10);
    return {
      summaryLabel: `${score} pts`,
      grid: [`Score: ${score} (${baseMoves} moves + ${remaining} remaining)`],
      metadata: { won: remaining === 0, perfect: false, baseMoves, remaining },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const pm = text.match(PERFECT_RE);
    const sm = text.match(PARTIAL_RE);
    if (!pm && !sm) return null;

    if (pm) {
      const score = parseFormattedInt(pm[1]!);
      if (!Number.isFinite(score) || score < 1) return null;
      const base: NotationEncodeInput = {
        gameSlug: "numbercrunch",
        puzzleNumber,
        puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
        score,
        maxScore: 50,
        won: true,
        summaryLabel: `${score} moves`,
        grid: [`${score} moves - Perfect clear! ✨`],
        metadata: { won: true, perfect: true, baseMoves: score, remaining: 0 },
      };
      const notation = this.encodeNotation(base);
      if (!NOTATION_RE.test(notation)) return null;
      return { ...base, notation, notationVersion: 1 };
    }

    const score = parseFormattedInt(sm![1]!);
    const baseMoves = parseFormattedInt(sm![2]!);
    const remaining = parseFormattedInt(sm![3]!);
    if (!Number.isFinite(score) || score < 1) return null;
    const base: NotationEncodeInput = {
      gameSlug: "numbercrunch",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 50,
      won: remaining === 0,
      summaryLabel: `${score} pts`,
      grid: [`Score: ${score} (${baseMoves} moves + ${remaining} remaining)`],
      metadata: {
        won: remaining === 0,
        perfect: false,
        baseMoves,
        remaining,
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
