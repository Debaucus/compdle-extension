import {
  normalizeShareText,
  parseFormattedInt,
  resolveLocalizedMonthDay,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const FULL_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;

// Exact emoji ladder from daily-headlines.com/assets/index-59v66DEH.js (Bf)
const DH_EMOJIS = ["🎯", "🏆", "🥈", "🥉", "👍", "🤷", "😢", "💀"] as const;
const EMOJI_TO_INDEX = new Map<string, number>(DH_EMOJIS.map((e, i) => [e, i]));

function resolveMonthDay(monthName: string, dayStr: string, fallbackDate?: string): string | null {
  const idx = FULL_MONTHS.findIndex((m) => m.toLowerCase() === monthName.toLowerCase());
  const day = Number.parseInt(dayStr, 10);
  if (idx < 0 || !Number.isFinite(day) || day < 1 || day > 31) return null;
  const refIso = fallbackDate && /^\d{4}-\d{2}-\d{2}$/.test(fallbackDate)
    ? fallbackDate
    : new Date().toISOString().slice(0, 10);
  const [refY, refM, refD] = refIso.split("-").map(Number);
  if (!refY || !refM || !refD) return null;
  let year = refY;
  const candidateMonth = idx + 1;
  if (candidateMonth > refM || (candidateMonth === refM && day > refD)) year -= 1;
  return `${year}-${String(candidateMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function formatDailyHeadlinesMonthDay(isoDate: string): string {
  const [, m, d] = isoDate.split("-").map(Number);
  if (!m || !d) return isoDate;
  return `${FULL_MONTHS[m - 1] ?? "January"} ${d}`;
}

const HEADER_RE = /^📰\s*(?:www\.)?daily-headlines\.com\s*📰\s*$/imu;
const DATE_RE = /^([\p{L}\p{M}]+)\.?\s+(\d{1,2})\s*$/imu;
const FINAL_RE = /^Final\s+score:\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const TOKEN_RE = /(\d{1,4})(🎯|🏆|🥈|🥉|👍|🤷|😢|💀)/gu;
const NOTATION_RE = /^dh(\d{1,5}):(\d{1,4}-[0-7](?:,\d{1,4}-[0-7]){0,11})$/;

function formatGridRow(scores: number[], indices: number[]): string {
  return scores.map((s, i) => `${s}${DH_EMOJIS[indices[i]!] ?? "🎯"}`).join(" ");
}

export const dailyheadlinesGame: GameDefinition = {
  slug: "dailyheadlines",
  name: "The Daily Headlines",
  url: "https://www.daily-headlines.com/",
  accentColor: "#1f2937",
  icon: "📰",
  description:
    "Guess the year of real historical newspaper headlines and score points based on how close you land.",
  direction: "higher_better",
  maxScore: 500,
  epochDate: "2025-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const total = Math.round(parsed.score);
    const scores = Array.isArray(parsed.metadata?.scores) ? parsed.metadata.scores : [];
    const indices = Array.isArray(parsed.metadata?.emojiIndices) ? parsed.metadata.emojiIndices : [];
    if (scores.length === 0 || scores.length !== indices.length || !Number.isFinite(total) || total < 0) {
      return "";
    }
    const body = scores.map((s, i) => `${Math.round(Number(s))}-${Math.round(Number(indices[i]))}`).join(",");
    return `dh${total}:${body}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const total = Number.parseInt(m[1]!, 10);
    const pairs = m[2]!.split(",").map((p) => p.split("-").map((n) => Number.parseInt(n, 10)));
    if (pairs.length === 0 || pairs.some((p) => p.length !== 2 || p[1]! < 0 || p[1]! >= DH_EMOJIS.length)) {
      return null;
    }
    const scores = pairs.map((p) => p[0]!);
    const emojiIndices = pairs.map((p) => p[1]!);
    return {
      summaryLabel: `${total.toLocaleString("en-US")} pts`,
      grid: [formatGridRow(scores, emojiIndices)],
      metadata: { total, scores, emojiIndices },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const dm = text.match(DATE_RE);
    const fm = text.match(FINAL_RE);
    if (!hm || !dm || !fm) return null;

    const puzzleDate = resolveLocalizedMonthDay(dm[1]!, dm[2]!, options?.fallbackDate);
    if (!puzzleDate) return null;
    const total = parseFormattedInt(fm[1]!);
    if (!Number.isFinite(total) || total < 0) return null;

    const tokens = [...text.matchAll(TOKEN_RE)];
    if (tokens.length === 0) return null;
    const scores = tokens.map((t) => Number.parseInt(t[1]!, 10));
    const emojiIndices = tokens.map((t) => EMOJI_TO_INDEX.get(t[2]!) ?? 0);

    const base: NotationEncodeInput = {
      gameSlug: "dailyheadlines",
      puzzleNumber: Number.parseInt(puzzleDate.replace(/-/g, ""), 10),
      puzzleDate,
      score: total,
      maxScore: 500,
      won: true,
      summaryLabel: `${total.toLocaleString("en-US")} pts`,
      grid: [formatGridRow(scores, emojiIndices)],
      metadata: { total, scores, emojiIndices },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
