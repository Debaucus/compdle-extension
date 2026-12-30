import {
  normalizeShareText,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^Centroid\s+(\d{4}-\d{2}-\d{2})\b/im;
const SCORE_RE = /^Score:\s*(\d{1,2})\s*\/\s*(\d{1,2})\b/im;
const ROUNDS_RE =
  /^EASY:\s*(\d{1,2})\/10\s*\((\d+(?:\.\d+)?)px\)\s*\|\s*MEDIUM:\s*(\d{1,2})\/10\s*\((\d+(?:\.\d+)?)px\)\s*\|\s*HARD:\s*(\d{1,2})\/10\s*\((\d+(?:\.\d+)?)px\)/im;
const NOTATION_RE =
  /^ct(\d{1,2})\/(\d{1,2}):(\d{1,2})-(\d+),(\d{1,2})-(\d+),(\d{1,2})-(\d+)$/;

function formatRoundsLine(
  g1: number, d1: number,
  g2: number, d2: number,
  g3: number, d3: number,
): string {
  return `EASY: ${g1}/10 (${(d1 / 10).toFixed(1)}px) | MEDIUM: ${g2}/10 (${(d2 / 10).toFixed(1)}px) | HARD: ${g3}/10 (${(d3 / 10).toFixed(1)}px)`;
}

export const centroidGame: GameDefinition = {
  slug: "centroid",
  name: "Centroid",
  url: "https://centroidgame.com/",
  accentColor: "#ea580c",
  icon: "📐",
  description:
    "Click the exact geometric center of mass across three daily shapes (Easy, Medium, Hard) scored out of 30.",
  direction: "higher_better",
  maxScore: 30,
  epochDate: "2026-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.round(parsed.score);
    const maxScore = Math.round(parsed.maxScore || 30);
    const line = parsed.grid[0] ?? "";
    const m = line.match(ROUNDS_RE);
    if (!m || !Number.isFinite(score) || score < 0 || score > maxScore) return "";
    const g1 = Number.parseInt(m[1]!, 10);
    const d1 = Math.round(Number.parseFloat(m[2]!) * 10);
    const g2 = Number.parseInt(m[3]!, 10);
    const d2 = Math.round(Number.parseFloat(m[4]!) * 10);
    const g3 = Number.parseInt(m[5]!, 10);
    const d3 = Math.round(Number.parseFloat(m[6]!) * 10);
    return `ct${score}/${maxScore}:${g1}-${d1},${g2}-${d2},${g3}-${d3}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const maxScore = Number.parseInt(m[2]!, 10);
    const g1 = Number.parseInt(m[3]!, 10);
    const d1 = Number.parseInt(m[4]!, 10);
    const g2 = Number.parseInt(m[5]!, 10);
    const d2 = Number.parseInt(m[6]!, 10);
    const g3 = Number.parseInt(m[7]!, 10);
    const d3 = Number.parseInt(m[8]!, 10);
    const totalDistance = Number(((d1 + d2 + d3) / 10).toFixed(1));
    return {
      summaryLabel: `${score}/${maxScore}`,
      grid: [formatRoundsLine(g1, d1, g2, d2, g3, d3)],
      metadata: { score, maxScore, totalDistance },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(HEADER_RE);
    const scoreMatch = text.match(SCORE_RE);
    const roundsMatch = text.match(ROUNDS_RE);
    if (!headerMatch || !scoreMatch || !roundsMatch) return null;

    const puzzleDate = headerMatch[1]!;
    const score = Number.parseInt(scoreMatch[1]!, 10);
    const maxScore = Number.parseInt(scoreMatch[2]!, 10);
    if (
      !Number.isFinite(score) ||
      !Number.isFinite(maxScore) ||
      maxScore <= 0 ||
      score < 0 ||
      score > maxScore
    ) {
      return null;
    }
    const g1 = Number.parseInt(roundsMatch[1]!, 10);
    const d1 = Math.round(Number.parseFloat(roundsMatch[2]!) * 10);
    const g2 = Number.parseInt(roundsMatch[3]!, 10);
    const d2 = Math.round(Number.parseFloat(roundsMatch[4]!) * 10);
    const g3 = Number.parseInt(roundsMatch[5]!, 10);
    const d3 = Math.round(Number.parseFloat(roundsMatch[6]!) * 10);
    const totalDistance = Number(((d1 + d2 + d3) / 10).toFixed(1));
    const dateNum = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);

    const base: NotationEncodeInput = {
      gameSlug: "centroid",
      puzzleNumber: dateNum,
      puzzleDate,
      score,
      maxScore,
      won: true,
      summaryLabel: `${score}/${maxScore}`,
      grid: [formatRoundsLine(g1, d1, g2, d2, g3, d3)],
      metadata: { score, maxScore, totalDistance },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
