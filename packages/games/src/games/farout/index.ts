import { normalizeShareText, resolveLocalizedMonthDay } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

function resolveMonthDayDate(monthAbbr: string, dayStr: string, fallbackDate?: string): string | null {
  const idx = SHORT_MONTHS.findIndex((m) => m.toLowerCase() === monthAbbr.toLowerCase());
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

export function formatFarOutShortDate(isoDate: string): string {
  const [, m, d] = isoDate.split("-").map(Number);
  if (!m || !d) return isoDate;
  return `${SHORT_MONTHS[m - 1] ?? "Jan"} ${d}`;
}

function scoreEmoji(score: number): string {
  if (score === 100) return "💯";
  if (score >= 90) return "🏆";
  if (score >= 70) return "🔥";
  if (score >= 50) return "💪";
  if (score >= 30) return "😅";
  if (score > 0) return "😬";
  return "🎯";
}

function diffBar(diff: number): string {
  if (diff === 0) return "🟢🟢🟢🟢🟢";
  if (diff <= 3) return "🟢🟢🟢🟢⚪";
  if (diff <= 10) return "🟢🟢🟢⚪⚪";
  if (diff <= 20) return "🟡🟡⚪⚪⚪";
  if (diff <= 40) return "🟠⚪⚪⚪⚪";
  return "🔴⚪⚪⚪⚪";
}

interface FarOutRound {
  diff: number;
  dir: "p" | "u" | "o";
}

function formatRoundLine(r: FarOutRound, idx: number): string {
  const label = r.dir === "p" ? "Perfect" : r.dir === "u" ? `${r.diff} under` : `${r.diff} over`;
  return `Q${idx + 1}: ${diffBar(r.diff)} ${label}`;
}

const HEADER_RE =
  /^(?:🎯\s*)?FAR\s+OUT\s+[—–-]\s+([\p{L}\p{M}]+)\.?\s+(\d{1,2})\b/imu;
const ROUND_RE = /^Q(\d+):\s*[🟢🟡🟠🔴⚪]+\s+(Perfect|(\d+(?:\.\d+)?)\s+(under|over))$/iu;
const SCORE_RE = /^Score:\s*(\d{1,3})\s*\/\s*100\b/im;
const NOTATION_RE = /^fo(\d{1,3}):(\d+(?:\.\d+)?[puo](?:,\d+(?:\.\d+)?[puo]){0,5})$/;

export const faroutGame: GameDefinition = {
  slug: "farout",
  name: "Far Out",
  url: "https://www.faroutquiz.com/",
  accentColor: "#10b981",
  icon: "🎯",
  description:
    "Guess three daily numerical trivia percentages or counts and score up to 100 based on how close you land.",
  direction: "higher_better",
  maxScore: 100,
  epochDate: "2026-03-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.round(parsed.score);
    if (!Number.isFinite(score) || score < 0 || score > 100) return "";
    const parts: string[] = [];
    for (const line of parsed.grid) {
      const m = line.match(ROUND_RE);
      if (!m) return "";
      if (/^perfect$/i.test(m[2]!)) {
        parts.push("0p");
      } else {
        const diff = m[3]!;
        const dir = m[4]!.toLowerCase() === "under" ? "u" : "o";
        parts.push(`${diff}${dir}`);
      }
    }
    if (parts.length === 0) return "";
    return `fo${score}:${parts.join(",")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    if (!Number.isFinite(score) || score < 0 || score > 100) return null;
    const rounds: FarOutRound[] = [];
    for (const tok of m[2]!.split(",")) {
      const rm = tok.match(/^(\d+(?:\.\d+)?)([puo])$/);
      if (!rm) return null;
      rounds.push({ diff: Number.parseFloat(rm[1]!), dir: rm[2] as "p" | "u" | "o" });
    }
    return {
      summaryLabel: `${score}/100`,
      grid: rounds.map((r, idx) => formatRoundLine(r, idx)),
      metadata: { score, emoji: scoreEmoji(score) },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(SCORE_RE);
    if (!hm || !sm) return null;
    const puzzleDate = resolveLocalizedMonthDay(hm[1]!, hm[2]!, options?.fallbackDate);
    if (!puzzleDate) return null;
    const score = Number.parseInt(sm[1]!, 10);
    if (!Number.isFinite(score) || score < 0 || score > 100) return null;

    const rounds: FarOutRound[] = [];
    for (const rawLine of text.split("\n")) {
      const m = rawLine.trim().match(ROUND_RE);
      if (!m) continue;
      if (/^perfect$/i.test(m[2]!)) {
        rounds.push({ diff: 0, dir: "p" });
      } else {
        rounds.push({
          diff: Number.parseFloat(m[3]!),
          dir: m[4]!.toLowerCase() === "under" ? "u" : "o",
        });
      }
    }
    if (rounds.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "farout",
      puzzleNumber: Number.parseInt(puzzleDate.replace(/-/g, ""), 10),
      puzzleDate,
      score,
      maxScore: 100,
      won: true,
      summaryLabel: `${score}/100`,
      grid: rounds.map((r, idx) => formatRoundLine(r, idx)),
      metadata: { score, emoji: scoreEmoji(score) },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
