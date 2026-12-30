import { normalizeShareText, resolveLocalizedMonthDay } from "../../normalize.js";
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

const BANDS: ReadonlyArray<readonly [number, string]> = [
  [100, "🎯"], [95, "🔥"], [90, "🏆"], [85, "🎉"], [80, "💫"],
  [70, "🙂"], [60, "😐"], [45, "😬"], [30, "🥶"], [0, "💀"],
];

function bandEmoji(score: number): string {
  for (const [min, emoji] of BANDS) {
    if (score >= min) return emoji;
  }
  return "💀";
}

function resolveFullMonthDay(monthName: string, dayStr: string, fallbackDate?: string): string | null {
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

export function formatFactualMonthDay(isoDate: string): string {
  const [, m, d] = isoDate.split("-").map(Number);
  if (!m || !d) return isoDate;
  return `${FULL_MONTHS[m - 1] ?? "January"} ${d}`;
}

const HEADER_RE =
  /^(?:https?:\/\/)?(?:www\.)?playfactual\.com\s+([\p{L}\p{M}]+)\.?\s+(\d{1,2})\b/imu;
const FINAL_RE = /^Final\s+score:\s*(\d{1,4})\b/im;
const TOKEN_RE = /(\d{1,3})\s*(?:🎯|🔥|🏆|🎉|💫|🙂|😐|😬|🥶|💀)/gu;
const NOTATION_RE = /^fc(\d{1,4}):(\d{1,3}(?:,\d{1,3}){0,11})$/;

function formatScoreRow(scores: number[]): string {
  return scores.map((s) => `${s}${bandEmoji(s)}`).join(" ");
}

export const factualGame: GameDefinition = {
  slug: "factual",
  name: "Factual",
  url: "https://www.playfactual.com/",
  accentColor: "#2563eb",
  icon: "📈",
  description:
    "Read six daily real-world scatter charts and place the missing data point accurately, scored up to 600.",
  direction: "higher_better",
  maxScore: 600,
  epochDate: "2026-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const total = Math.round(parsed.score);
    const row = parsed.grid[0] ?? "";
    const scores = [...row.matchAll(TOKEN_RE)].map((m) => Number.parseInt(m[1]!, 10));
    if (scores.length === 0 || !Number.isFinite(total) || total < 0 || total > 1200) return "";
    return `fc${total}:${scores.join(",")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const total = Number.parseInt(m[1]!, 10);
    const scores = m[2]!.split(",").map((s) => Number.parseInt(s, 10));
    if (scores.length === 0 || scores.some((s) => !Number.isFinite(s) || s < 0 || s > 100)) return null;
    const maxScore = scores.length * 100;
    return {
      summaryLabel: `${total}/${maxScore}`,
      grid: [formatScoreRow(scores)],
      metadata: { total, scores, maxScore },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const fm = text.match(FINAL_RE);
    if (!hm || !fm) return null;
    const puzzleDate = resolveLocalizedMonthDay(hm[1]!, hm[2]!, options?.fallbackDate);
    if (!puzzleDate) return null;
    const total = Number.parseInt(fm[1]!, 10);
    const scores = [...text.matchAll(TOKEN_RE)].map((m) => Number.parseInt(m[1]!, 10));
    if (scores.length === 0 || !Number.isFinite(total) || total < 0) return null;
    const maxScore = scores.length * 100;

    const base: NotationEncodeInput = {
      gameSlug: "factual",
      puzzleNumber: Number.parseInt(puzzleDate.replace(/-/g, ""), 10),
      puzzleDate,
      score: total,
      maxScore,
      won: true,
      summaryLabel: `${total}/${maxScore}`,
      grid: [formatScoreRow(scores)],
      metadata: { total, scores, maxScore },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
