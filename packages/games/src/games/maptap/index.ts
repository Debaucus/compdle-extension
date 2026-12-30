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

// Exact emoji ladder from maptap.gg/js/jjbasics.js?v=59 + goose (0) and mind-blown (100)
const MAPTAP_EMOJIS = Array.from(
  "💀🤮👽👻😭😱🤢😝😵🤬🥺🧊😒❄😥🙈😪😴🥶😶😕😞😨😟🫣😔🤫🤨😑😐🫢🙃🙂😁😂🤗🌞👏✨🌟💫🎓🎉👑🏆🏅🔥🎯🪿🤯",
);
const EMOJI_TO_INDEX = new Map<string, number>(
  MAPTAP_EMOJIS.map((e, i) => [e, i]),
);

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

export function formatMapTapMonthDay(isoDate: string): string {
  const [, m, d] = isoDate.split("-").map(Number);
  if (!m || !d) return isoDate;
  return `${FULL_MONTHS[m - 1] ?? "January"} ${d}`;
}

const HEADER_RE =
  /^(?:<https:\/\/maptap\.gg>|https:\/\/maptap\.gg|www\.maptap\.gg|MapTap)\s+([\p{L}\p{M}]+)\.?\s+(\d{1,2})\b/imu;
const FINAL_RE = /^Final\s+score:\s*((?:\d{1,3}(?:,\d{3})+|\d{1,4}))(\s+Antipode!)?(?=\s|$)/im;
const SCORE_EMOJI_TOKEN_RE = /(\d{1,3})(\p{Extended_Pictographic}\uFE0F?)/gu;
const NOTATION_RE = /^mt(\d{1,4})(a?):(\d{1,3}-\d{1,2}(?:,\d{1,3}-\d{1,2}){4})$/;

function extractEmojiTokens(text: string): Array<{ score: number; emojiIndex: number }> {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const tokens: Array<{ score: number; emojiIndex: number }> = [];
  for (const line of lines) {
    if (/^(?:<https:\/\/|https:\/\/|www\.|MapTap|Final\s+score:|🔥|#MapTap)/i.test(line)) continue;
    for (const m of line.matchAll(SCORE_EMOJI_TOKEN_RE)) {
      const score = Number.parseInt(m[1]!, 10);
      const rawEmoji = m[2]!.replace(/\uFE0F/g, "");
      const idx = EMOJI_TO_INDEX.get(m[2]!) ?? EMOJI_TO_INDEX.get(rawEmoji) ?? -1;
      if (score >= 0 && score <= 100 && idx >= 0) {
        tokens.push({ score, emojiIndex: idx });
      }
      if (tokens.length === 5) return tokens;
    }
  }
  return tokens;
}

function formatGridRow(scores: number[], indices: number[]): string {
  return scores.map((s, i) => `${s}${MAPTAP_EMOJIS[indices[i]!] ?? "🎯"}`).join(" ");
}

export const maptapGame: GameDefinition = {
  slug: "maptap",
  name: "MapTap",
  url: "https://maptap.gg/",
  accentColor: "#0ea5e9",
  icon: "🗺️",
  description:
    "Pin five daily cities and landmarks around an interactive 3D globe for up to 1,000 points: created by John Donham.",
  direction: "higher_better",
  maxScore: 1000,
  epochDate: "2024-06-22",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const total = Math.round(parsed.score);
    const scores = Array.isArray(parsed.metadata?.roundScores) ? parsed.metadata.roundScores : [];
    const indices = Array.isArray(parsed.metadata?.emojiIndices) ? parsed.metadata.emojiIndices : [];
    if (scores.length !== 5 || indices.length !== 5 || !Number.isFinite(total) || total < 0 || total > 1000) {
      return "";
    }
    const anti = parsed.metadata?.antipode === true ? "a" : "";
    const body = scores.map((s, i) => `${Math.round(Number(s))}-${Math.round(Number(indices[i]))}`).join(",");
    return `mt${total}${anti}:${body}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const total = Number.parseInt(m[1]!, 10);
    if (!Number.isFinite(total) || total < 0 || total > 1000) return null;
    const antipode = m[2] === "a";
    const pairs = m[3]!.split(",").map((p) => p.split("-").map((n) => Number.parseInt(n, 10)));
    if (pairs.length !== 5 || pairs.some((p) => p.length !== 2 || p[0]! < 0 || p[0]! > 100 || p[1]! < 0 || p[1]! >= MAPTAP_EMOJIS.length)) {
      return null;
    }
    const roundScores = pairs.map((p) => p[0]!);
    const emojiIndices = pairs.map((p) => p[1]!);
    return {
      summaryLabel: `${total}/1000`,
      grid: [formatGridRow(roundScores, emojiIndices)],
      metadata: { total, roundScores, emojiIndices, antipode },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const fm = text.match(FINAL_RE);
    if (!hm || !fm) return null;
    const puzzleDate = resolveLocalizedMonthDay(hm[1]!, hm[2]!, options?.fallbackDate);
    if (!puzzleDate) return null;
    const total = Number.parseInt(fm[1]!.replace(/,/g, ""), 10);
    const antipode = Boolean(fm[2]);
    if (!Number.isFinite(total) || total < 0 || total > 1000) return null;

    const tokens = extractEmojiTokens(text);
    if (tokens.length !== 5) return null;
    const roundScores = tokens.map((t) => t.score);
    const emojiIndices = tokens.map((t) => t.emojiIndex);

    const base: NotationEncodeInput = {
      gameSlug: "maptap",
      puzzleNumber: Number.parseInt(puzzleDate.replace(/-/g, ""), 10),
      puzzleDate,
      score: total,
      maxScore: 1000,
      won: true,
      summaryLabel: `${total}/1000`,
      grid: [formatGridRow(roundScores, emojiIndices)],
      metadata: { total, roundScores, emojiIndices, antipode },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
