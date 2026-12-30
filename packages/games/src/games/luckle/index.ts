import {
  normalizeShareText,
  parseDurationSeconds,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const HEADER_RE =
  /^Luckle\s+Daily\s*[—–-]\s*(\d{4}-\d{2}-\d{2})(?:\s*🎲)?\s*$/imu;
const ROLLS_RE =
  /^Total\s+Rolls:\s*(\d+)\s*\|\s*L1:\s*(\d+)\s*\|\s*L2:\s*(\d+)\s*\|\s*L3:\s*(\d+)\s*$/im;
const TIME_RE =
  /^Time:\s*(\d+:\d{2}(?::\d{2})?)\s*\|\s*Streak:\s*(\d+)\s*$/im;
const NOTATION_RE = /^lck(\d+)a(\d+)b(\d+)c(\d+)t(\d+)s(\d+)$/;

function formatLuckleTime(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

export const luckleGame: GameDefinition = {
  slug: "luckle",
  name: "Luckle",
  url: "https://luckle.org/",
  accentColor: "#7c3aed",
  icon: "🎲",
  description:
    "Roll your way through three daily luck tiers in as few total rolls as possible.",
  direction: "lower_better",
  maxScore: 500,
  epochDate: "2026-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const total = Math.max(0, Math.round(parsed.score));
    const l1 = Math.max(0, Math.round(Number(parsed.metadata?.l1 ?? 0)));
    const l2 = Math.max(0, Math.round(Number(parsed.metadata?.l2 ?? 0)));
    const l3 = Math.max(0, Math.round(Number(parsed.metadata?.l3 ?? 0)));
    const seconds = Math.max(
      0,
      Math.round(Number(parsed.metadata?.seconds ?? 0)),
    );
    const streak = Math.max(
      0,
      Math.round(Number(parsed.metadata?.streak ?? 0)),
    );
    return `lck${total}a${l1}b${l2}c${l3}t${seconds}s${streak}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const total = Number.parseInt(m[1]!, 10);
    const l1 = Number.parseInt(m[2]!, 10);
    const l2 = Number.parseInt(m[3]!, 10);
    const l3 = Number.parseInt(m[4]!, 10);
    const seconds = Number.parseInt(m[5]!, 10);
    const streak = Number.parseInt(m[6]!, 10);
    return {
      summaryLabel: `${total} ${total === 1 ? "roll" : "rolls"}`,
      grid: [
        `Total Rolls: ${total} | L1: ${l1} | L2: ${l2} | L3: ${l3}`,
        `Time: ${formatLuckleTime(seconds)} | Streak: ${streak}`,
      ],
      metadata: {
        won: true,
        l1,
        l2,
        l3,
        seconds,
        streak,
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = text.match(ROLLS_RE);
    const tm = text.match(TIME_RE);
    if (!hm || !rm || !tm) return null;

    const puzzleDate = hm[1]!;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const total = Number.parseInt(rm[1]!, 10);
    const l1 = Number.parseInt(rm[2]!, 10);
    const l2 = Number.parseInt(rm[3]!, 10);
    const l3 = Number.parseInt(rm[4]!, 10);
    const seconds = parseDurationSeconds(tm[1]!);
    const streak = Number.parseInt(tm[2]!, 10);
    if (
      !Number.isFinite(total) ||
      !Number.isFinite(l1) ||
      !Number.isFinite(l2) ||
      !Number.isFinite(l3) ||
      seconds === null ||
      !Number.isFinite(streak)
    ) {
      return null;
    }

    const base: NotationEncodeInput = {
      gameSlug: "luckle",
      puzzleNumber,
      puzzleDate,
      score: total,
      maxScore: 500,
      won: true,
      summaryLabel: `${total} ${total === 1 ? "roll" : "rolls"}`,
      grid: [
        `Total Rolls: ${total} | L1: ${l1} | L2: ${l2} | L3: ${l3}`,
        `Time: ${formatLuckleTime(seconds)} | Streak: ${streak}`,
      ],
      metadata: {
        won: true,
        l1,
        l2,
        l3,
        seconds,
        streak,
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
