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

const KUROMASU_EPOCH = "2026-01-01";

const HEADER_RE = /^Kuromasu\s+(?:Small\s+)?#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const STARS_RE = /^Final\s+score:\s*(★+)\s*$/mu;
const TIME_RE = /^Time:\s*(?:(\d+)\s+minutes?,?\s*)?(\d+)\s+seconds?!?\s*$/im;
const NOTATION_RE = /^kr(\d{1,5}):s([0-9])$/;

function formatVerbose(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const parts: string[] = [];
  if (mins) parts.push(`${mins} minute${mins !== 1 ? "s" : ""}`);
  parts.push(`${secs} second${secs !== 1 ? "s" : ""}`);
  return parts.join(", ");
}

function formatCompact(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export const kuromasuGame: GameDefinition = {
  slug: "kuromasu",
  name: "Kuromasu",
  url: "https://nibble.games/kuromasu/kuromasu-small.html",
  accentColor: "#334155",
  icon: "⬛",
  description:
    "Shade cells on a daily Kuromasu grid so every numbered square sees the exact right count of white squares.",
  direction: "lower_better",
  maxScore: 3600,
  epochDate: KUROMASU_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const seconds = Math.max(0, Math.min(99999, Math.round(parsed.score)));
    const stars = Math.max(0, Math.min(9, Math.round(Number(parsed.metadata?.stars ?? 0))));
    return `kr${seconds}:s${stars}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const seconds = Number.parseInt(m[1]!, 10);
    const stars = Number.parseInt(m[2]!, 10);
    const starStr = "★".repeat(stars);
    return {
      summaryLabel: `${formatCompact(seconds)}${starStr ? ` (${starStr})` : ""}`,
      grid: [starStr || "-"],
      metadata: { seconds, stars },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const tm = text.match(TIME_RE);
    if (!hm || !tm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const mins = tm[1] ? Number.parseInt(tm[1], 10) : 0;
    const secs = Number.parseInt(tm[2]!, 10);
    const seconds = mins * 60 + secs;
    if (!Number.isFinite(seconds) || seconds < 0) return null;

    const sm = text.match(STARS_RE);
    const stars = sm ? Math.min(9, [...sm[1]!].length) : 0;
    const starStr = "★".repeat(stars);

    const base: NotationEncodeInput = {
      gameSlug: "kuromasu",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(KUROMASU_EPOCH, puzzleNumber),
      score: seconds,
      maxScore: 3600,
      won: true,
      summaryLabel: `${formatCompact(seconds)}${starStr ? ` (${starStr})` : ""}`,
      grid: [starStr || "-"],
      metadata: { seconds, stars, verboseTime: formatVerbose(seconds) },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
