import { normalizeShareText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^Estimania\s+(\d{4}-\d{2}-\d{2})(?:\s+[—–-]\s+(.+))?$/im;
const BAR_ROW_RE = /([█░]{10})\s+(\d{1,3})\s*$/u;
const TOTAL_RE = /^Total:\s*(\d{1,3})\s*\/\s*(\d{1,3})\b/im;
const NOTATION_RE = /^em(\d{1,3})\/(\d{1,3}):(\d{1,3}(?:,\d{1,3}){0,9})$/;

function scoreEmoji(total: number): string {
  if (total >= 450) return "🏆";
  if (total >= 375) return "🎯";
  if (total >= 275) return "👍";
  if (total >= 175) return "🤔";
  if (total >= 75) return "😬";
  return "💀";
}

function buildRows(scores: number[]): string[] {
  return scores.map((s, idx) => {
    const filled = Math.max(0, Math.min(10, Math.round((s / 100) * 10)));
    const bar = "█".repeat(filled) + "░".repeat(10 - filled);
    return `Q${idx + 1}: ${bar} ${s}`;
  });
}

export const estimaniaGame: GameDefinition = {
  slug: "estimania",
  name: "Estimania",
  url: "https://estimania.app/",
  accentColor: "#0d9488",
  icon: "📊",
  description:
    "Answer 5 daily real-world Fermi estimation questions scored on a logarithmic scale up to 500 points.",
  direction: "higher_better",
  maxScore: 500,
  epochDate: "2026-04-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const total = Math.round(parsed.score);
    const maxScore = Math.round(parsed.maxScore || 500);
    const scores: number[] = [];
    for (const row of parsed.grid) {
      const m = row.match(/(\d{1,3})\s*$/);
      if (!m) return "";
      const val = Number.parseInt(m[1]!, 10);
      if (!Number.isFinite(val) || val < 0 || val > 100) return "";
      scores.push(val);
    }
    if (scores.length === 0 || !Number.isFinite(total) || total < 0 || total > maxScore) return "";
    return `em${total}/${maxScore}:${scores.join(",")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const total = Number.parseInt(m[1]!, 10);
    const maxScore = Number.parseInt(m[2]!, 10);
    const scores = m[3]!.split(",").map((s) => Number.parseInt(s, 10));
    if (scores.length === 0 || scores.some((s) => !Number.isFinite(s) || s < 0 || s > 100)) {
      return null;
    }
    return {
      summaryLabel: `${total}/${maxScore}`,
      grid: buildRows(scores),
      metadata: { total, maxScore, scores, emoji: scoreEmoji(total) },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const tm = text.match(TOTAL_RE);
    if (!hm || !tm) return null;

    const puzzleDate = hm[1]!;
    const puzzleTitle = hm[2]?.trim() || undefined;
    const total = Number.parseInt(tm[1]!, 10);
    const maxScore = Number.parseInt(tm[2]!, 10);
    if (!Number.isFinite(total) || !Number.isFinite(maxScore) || maxScore <= 0 || total < 0 || total > maxScore) {
      return null;
    }

    const scores: number[] = [];
    for (const rawLine of text.split("\n")) {
      const m = rawLine.trim().match(BAR_ROW_RE);
      if (m) {
        const val = Number.parseInt(m[2]!, 10);
        if (Number.isFinite(val) && val >= 0 && val <= 100) scores.push(val);
      }
    }
    if (scores.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "estimania",
      puzzleNumber: Number.parseInt(puzzleDate.replace(/-/g, ""), 10),
      puzzleDate,
      ...(puzzleTitle ? { puzzleTitle } : {}),
      score: total,
      maxScore,
      won: true,
      summaryLabel: `${total}/${maxScore}`,
      grid: buildRows(scores),
      metadata: { total, maxScore, scores, emoji: scoreEmoji(total) },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
