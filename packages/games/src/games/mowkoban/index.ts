import {
  formatDurationSeconds,
  normalizeShareText,
  parseDurationSeconds,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^Mowkoban\s+(\d{4}-\d{2}-\d{2})\s*$/im;
const STAT_RE = /^\+(\d+)\s+\((\d+:\d{2}(?::\d{2})?)\)(?:\s*🔥\s*(\d+))?\s*$/mu;
const NOTATION_RE = /^mwk(\d+)t(\d+)(?:s(\d+))?$/;

export const mowkobanGame: GameDefinition = {
  slug: "mowkoban",
  name: "Mowkoban",
  url: "https://mowkoban.com/",
  accentColor: "#15803d",
  icon: "🌿",
  description:
    "Push and mow your way through the daily Sokoban lawn puzzle with as few moves over par as possible.",
  direction: "lower_better",
  maxScore: 100,
  epochDate: "2026-08-17",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const over = Math.max(0, Math.round(parsed.score));
    const secs = Math.max(0, Math.round(Number(parsed.metadata?.seconds ?? 0)));
    const streak = Number(parsed.metadata?.streak);
    const streakPart =
      Number.isFinite(streak) && streak >= 0 ? `s${Math.round(streak)}` : "";
    return `mwk${over}t${secs}${streakPart}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const over = Number.parseInt(m[1]!, 10);
    const seconds = Number.parseInt(m[2]!, 10);
    const streak = m[3] ? Number.parseInt(m[3], 10) : undefined;
    const timeStr = formatDurationSeconds(seconds).padStart(5, "0");
    return {
      summaryLabel: `+${over} (${timeStr})`,
      grid: [
        `+${over} (${timeStr})${streak !== undefined ? ` 🔥 ${streak}` : ""}`,
      ],
      metadata: {
        won: true,
        over,
        seconds,
        ...(streak !== undefined ? { streak } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(STAT_RE);
    if (!hm || !sm) return null;

    const puzzleDate = hm[1]!;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const over = Number.parseInt(sm[1]!, 10);
    const seconds = parseDurationSeconds(sm[2]!);
    const streak = sm[3] ? Number.parseInt(sm[3], 10) : undefined;
    if (!Number.isFinite(over) || seconds === null) return null;
    const timeStr = formatDurationSeconds(seconds).padStart(5, "0");

    const base: NotationEncodeInput = {
      gameSlug: "mowkoban",
      puzzleNumber,
      puzzleDate,
      score: over,
      maxScore: 100,
      won: true,
      summaryLabel: `+${over} (${timeStr})`,
      grid: [
        `+${over} (${timeStr})${streak !== undefined ? ` 🔥 ${streak}` : ""}`,
      ],
      metadata: {
        won: true,
        over,
        seconds,
        ...(streak !== undefined ? { streak } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
