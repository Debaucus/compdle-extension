import {
  normalizeShareText,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const UMPSCOUNT_HEADER_RE =
  /^⚾\s*Ump['’]s\s+Count\s*[·•\-–—]\s*([A-Za-z]{3,9})\s+(\d{1,2})(?:,?\s*(\d{4}))?/im;
const UMPSCOUNT_POINTS_RE = /(\d{1,3}(?:\.\d{1,2})?)\s*\/\s*(\d{2,3})\b/;
const UMPSCOUNT_CALLS_RE = /^((?:🟩|🟥|⬛){3,10})\s+(\d{1,2})\/(\d{1,2})/mu;
const UMPSCOUNT_NOTATION_RE = /^uc(\d{1,3}(?:\.\d{1,2})?)\/(\d{2,3}):([GRB]{3,10})$/;

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const EMOJI_TO_CODE: Record<string, string> = {
  "🟩": "G",
  "🟥": "R",
  "⬛": "B",
};

const CODE_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  R: "🟥",
  B: "⬛",
};

function tierEmoji(score: number, maxScore: number): string {
  const ratio = maxScore > 0 ? score / maxScore : 0;
  if (ratio >= 0.95) return "👑";
  if (ratio >= 0.8) return "🏆";
  if (ratio >= 0.6) return "🏅";
  if (ratio >= 0.4) return "🧢";
  return "🍼";
}

function resolveDate(
  monthStr: string,
  dayStr: string,
  yearStr: string | undefined,
  fallbackDate?: string,
): string | null {
  const month = MONTHS[monthStr.toLowerCase()];
  const day = Number.parseInt(dayStr, 10);
  if (!month || !Number.isFinite(day) || day < 1 || day > 31) return null;

  const refIso = fallbackDate ?? new Date().toISOString().slice(0, 10);
  const [refY, refM, refD] = refIso.split("-").map(Number);
  let year = yearStr ? Number.parseInt(yearStr, 10) : refY!;
  if (!yearStr && refY && refM && refD) {
    const candidateMs = Date.UTC(year, month - 1, day);
    const refMs = Date.UTC(refY, refM - 1, refD);
    if (candidateMs - refMs > 2 * 86_400_000) {
      year -= 1;
    }
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt.toISOString().slice(0, 10);
}

function formatShortDate(isoDate: string): string {
  const names = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const [, m, d] = isoDate.split("-").map(Number);
  return `${names[(m ?? 1) - 1] ?? "Jan"} ${d ?? 1}`;
}

export function formatUmpscountDate(isoDate: string): string {
  return formatShortDate(isoDate);
}

export const umpscountGame: GameDefinition = {
  slug: "umpscount",
  name: "Ump's Count",
  url: "https://umpscount.com/",
  accentColor: "#dc2626",
  icon: "⚾",
  description:
    "Watch five pitches from behind home plate, call ball or strike, and beat the zone.",
  direction: "higher_better",
  maxScore: 50,
  epochDate: "2026-12-03",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const maxScore = Math.round(parsed.maxScore || 50);
    const score = Number(parsed.score.toFixed(2));
    const codes =
      typeof parsed.metadata?.calls === "string"
        ? parsed.metadata.calls.replace(/[^GRB]/g, "")
        : "";
    if (
      !Number.isFinite(score) ||
      score < 0 ||
      score > maxScore ||
      maxScore < 10 ||
      maxScore > 500 ||
      codes.length < 3 ||
      codes.length > 10
    ) {
      return "";
    }
    const scoreText = Number.isInteger(score)
      ? String(score)
      : String(score).replace(/0+$/, "").replace(/\.$/, "");
    return `uc${scoreText}/${maxScore}:${codes}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(UMPSCOUNT_NOTATION_RE);
    if (!match) return null;
    const score = Number(Number.parseFloat(match[1]!).toFixed(2));
    const maxScore = Number.parseInt(match[2]!, 10);
    const codes = match[3]!;
    if (
      !Number.isFinite(score) ||
      score < 0 ||
      score > maxScore ||
      maxScore < 10 ||
      maxScore > 500
    ) {
      return null;
    }
    const correct = [...codes].filter((c) => c === "G").length;
    const emojis = [...codes].map((c) => CODE_TO_EMOJI[c] ?? "⬛").join("");
    const scoreText = Number.isInteger(score)
      ? String(score)
      : score.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
    return {
      summaryLabel: `${scoreText}/${maxScore}`,
      grid: [`${emojis} ${correct}/${codes.length}`],
      metadata: {
        score,
        maxScore,
        calls: codes,
        correct,
        totalCalls: codes.length,
        badge: tierEmoji(score, maxScore),
      },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(UMPSCOUNT_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleDate = resolveDate(
      headerMatch[1]!,
      headerMatch[2]!,
      headerMatch[3],
      options?.fallbackDate,
    );
    if (!puzzleDate) return null;

    const pointsMatch = text.match(UMPSCOUNT_POINTS_RE);
    const callsMatch = stripEmojiVariationSelectors(text).match(UMPSCOUNT_CALLS_RE);
    if (!pointsMatch || !callsMatch) return null;

    const score = Number(Number.parseFloat(pointsMatch[1]!).toFixed(2));
    const maxScore = Number.parseInt(pointsMatch[2]!, 10);
    if (
      !Number.isFinite(score) ||
      score < 0 ||
      score > maxScore ||
      maxScore < 10 ||
      maxScore > 500
    ) {
      return null;
    }

    const calls = Array.from(callsMatch[1]!)
      .map((e) => EMOJI_TO_CODE[e] ?? "B")
      .join("");
    const correct = [...calls].filter((c) => c === "G").length;
    const scoreText = Number.isInteger(score)
      ? String(score)
      : score.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");

    const dateNum = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const base: NotationEncodeInput = {
      gameSlug: "umpscount",
      puzzleNumber: dateNum,
      puzzleDate,
      score,
      maxScore,
      won: correct > 0,
      summaryLabel: `${scoreText}/${maxScore}`,
      grid: [`${callsMatch[1]!} ${correct}/${calls.length}`],
      metadata: {
        score,
        maxScore,
        calls,
        correct,
        totalCalls: calls.length,
        badge: tierEmoji(score, maxScore),
      },
    };
    const notation = this.encodeNotation(base);
    if (!UMPSCOUNT_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
