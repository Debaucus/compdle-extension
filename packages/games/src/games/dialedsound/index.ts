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

const HEADER_RE =
  /^Sound\s+Daily\s+[—–-]\s+([\p{L}\p{M}]+)\.?\s+(\d{1,2})\b/imu;
const SCORE_RE = /^(\d{1,2}(?:[.,]\d{1,2})?)\s*\/\s*(\d{1,3})\s+([🟩🟨🟧🟥]{1,10})$/mu;
const NOTATION_RE = /^ds(\d{1,5})\/(\d{1,3}):([GYOR]{1,10})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G", "🟨": "Y", "🟧": "O", "🟥": "R",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩", Y: "🟨", O: "🟧", R: "🟥",
};

function resolveMonthDayDate(monthAbbr: string, dayStr: string, fallbackDate?: string): string | null {
  const monthIdx = SHORT_MONTHS.findIndex((m) => m.toLowerCase() === monthAbbr.toLowerCase());
  const day = Number.parseInt(dayStr, 10);
  if (monthIdx < 0 || !Number.isFinite(day) || day < 1 || day > 31) return null;
  const refIso = fallbackDate && /^\d{4}-\d{2}-\d{2}$/.test(fallbackDate)
    ? fallbackDate
    : new Date().toISOString().slice(0, 10);
  const [refY, refM, refD] = refIso.split("-").map(Number);
  if (!refY || !refM || !refD) return null;
  let year = refY;
  const candidateMonth = monthIdx + 1;
  if (candidateMonth > refM || (candidateMonth === refM && day > refD)) year -= 1;
  return `${year}-${String(candidateMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export const dialedsoundGame: GameDefinition = {
  slug: "dialedsound",
  name: "Dialed Sound",
  url: "https://dialed.gg/sound",
  accentColor: "#0ea5e9",
  icon: "🎧",
  description:
    "Hear 5 target musical tones and recreate each pitch from memory using frequency controls, scored out of 50.",
  direction: "higher_better",
  maxScore: 50,
  epochDate: "2026-03-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const maxScore = Math.round(parsed.maxScore || 50);
    const hundredths = Math.round(parsed.score * 100);
    if (!Number.isFinite(hundredths) || hundredths < 0 || hundredths > maxScore * 100 || maxScore <= 0) return "";
    const ascii = [...(parsed.grid[0] ?? "")].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (!ascii) return "";
    return `ds${hundredths}/${maxScore}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const hundredths = Number.parseInt(m[1]!, 10);
    const maxScore = Number.parseInt(m[2]!, 10);
    const ascii = m[3]!;
    if (!Number.isFinite(hundredths) || !Number.isFinite(maxScore) || maxScore <= 0) return null;
    const score = Number((hundredths / 100).toFixed(2));
    const emojiRow = [...ascii].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    if (!emojiRow) return null;
    return {
      summaryLabel: `${score.toFixed(2)}/${maxScore}`,
      grid: [emojiRow],
      metadata: { score, maxScore },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(SCORE_RE);
    if (!hm || !sm) return null;
    const score = Number(Number.parseFloat(sm[1]!.replace(",", ".")).toFixed(2));
    const maxScore = Number.parseInt(sm[2]!, 10);
    const emojiRow = sm[3]!;
    if (!Number.isFinite(score) || maxScore <= 0 || score < 0 || score > maxScore) return null;
    const puzzleDate = resolveLocalizedMonthDay(hm[1]!, hm[2]!, options?.fallbackDate);
    if (!puzzleDate) return null;
    const base: NotationEncodeInput = {
      gameSlug: "dialedsound",
      puzzleNumber: Number.parseInt(puzzleDate.replace(/-/g, ""), 10),
      puzzleDate,
      score,
      maxScore,
      won: true,
      summaryLabel: `${score.toFixed(2)}/${maxScore}`,
      grid: [emojiRow],
      metadata: { score, maxScore },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
