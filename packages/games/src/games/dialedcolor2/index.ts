import {
  normalizeShareText,
  resolveLocalizedMonthDay,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const HEADER_RE =
  /^Color2\s+Daily\s+[—–-]\s+([\p{L}\p{M}]+)\.?\s+(\d{1,2})\b/imu;
const SCORE_RE = /^(\d{1,2}(?:[.,]\d{1,2})?)\s*\/\s*(\d{1,3})\s+([🟩🟨🟧🟥]{1,10})$/mu;
const NOTATION_RE = /^d2(\d{1,5})\/(\d{1,3}):([GYOR]{1,10})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟧": "O",
  "🟥": "R",
};

const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  O: "🟧",
  R: "🟥",
};

function resolveMonthDayDate(monthAbbr: string, dayStr: string, fallbackDate?: string): string | null {
  const monthIdx = SHORT_MONTHS.findIndex(
    (m) => m.toLowerCase() === monthAbbr.toLowerCase(),
  );
  const day = Number.parseInt(dayStr, 10);
  if (monthIdx < 0 || !Number.isFinite(day) || day < 1 || day > 31) return null;

  const refIso =
    fallbackDate && /^\d{4}-\d{2}-\d{2}$/.test(fallbackDate)
      ? fallbackDate
      : new Date().toISOString().slice(0, 10);
  const [refY, refM, refD] = refIso.split("-").map(Number);
  if (!refY || !refM || !refD) return null;

  let year = refY;
  const candidateMonth = monthIdx + 1;
  if (candidateMonth > refM || (candidateMonth === refM && day > refD)) {
    year -= 1;
  }
  return `${year}-${String(candidateMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export const dialedcolor2Game: GameDefinition = {
  slug: "dialedcolor2",
  name: "Dialed Color2",
  url: "https://dialed.gg/color2",
  accentColor: "#f43f5e",
  icon: "🖌️",
  description:
    "Recall the true colors of iconic cartoon characters, logos, and Pokémon across 5 daily rounds, scored out of 50.",
  direction: "higher_better",
  maxScore: 50,
  epochDate: "2026-05-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const maxScore = Math.round(parsed.maxScore || 50);
    const hundredths = Math.round(parsed.score * 100);
    if (
      !Number.isFinite(hundredths) ||
      hundredths < 0 ||
      hundredths > maxScore * 100 ||
      !Number.isFinite(maxScore) ||
      maxScore <= 0
    ) {
      return "";
    }
    const row = parsed.grid[0] ?? "";
    const ascii = [...row].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (!ascii) return "";
    return `d2${hundredths}/${maxScore}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(NOTATION_RE);
    if (!match) return null;
    const hundredths = Number.parseInt(match[1]!, 10);
    const maxScore = Number.parseInt(match[2]!, 10);
    const ascii = match[3]!;
    if (!Number.isFinite(hundredths) || !Number.isFinite(maxScore) || maxScore <= 0) {
      return null;
    }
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
    const headerMatch = text.match(HEADER_RE);
    if (!headerMatch) return null;

    const scoreMatch = text.match(SCORE_RE);
    if (!scoreMatch) return null;

    const score = Number(Number.parseFloat(scoreMatch[1]!.replace(",", ".")).toFixed(2));
    const maxScore = Number.parseInt(scoreMatch[2]!, 10);
    const emojiRow = scoreMatch[3]!;
    if (
      !Number.isFinite(score) ||
      !Number.isFinite(maxScore) ||
      maxScore <= 0 ||
      score < 0 ||
      score > maxScore
    ) {
      return null;
    }

    const puzzleDate = resolveLocalizedMonthDay(
      headerMatch[1]!,
      headerMatch[2]!,
      options?.fallbackDate,
    );
    if (!puzzleDate) return null;
    const dateNum = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);

    const base: NotationEncodeInput = {
      gameSlug: "dialedcolor2",
      puzzleNumber: dateNum,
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

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
