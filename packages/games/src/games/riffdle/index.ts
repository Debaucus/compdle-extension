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

// synthia.space/riffdle: EPOCH = Date.UTC(2026, 5, 7), num = currentDayIndex + 1 (#1 = 2026-06-07, Europe/Zurich)
const EPOCH = "2026-06-06";

const HEADER_RE = /^Riffdle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const LVL_RE = /^lvl:\s*((?:🌶\uFE0F?){1,3})\s*$/imu;
const STATS_RE =
  /(\d+)\s+attempts?\s*·\s*(?:No\s+clues|(\d+)\s+clues?)/i;
const ROW_RE = /^(?:(?:🟦|🟪|⬛)\uFE0F?){4,16}$/u;
const NOTATION_RE =
  /^rfd([1-9]\d*|X):([1-3])c(\d+):([BPA]{4,16}(?:\/[BPA]{4,16})*)$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟦": "B",
  "🟪": "P",
  "⬛": "A",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  B: "🟦",
  P: "🟪",
  A: "⬛",
};

function rowToAscii(row: string): string {
  return [...row.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

export const riffdleGame: GameDefinition = {
  slug: "riffdle",
  name: "Riffdle",
  url: "https://www.synthia.space/riffdle",
  accentColor: "#3b82f6",
  icon: "🎹",
  description:
    "Listen to a daily musical riff and replay the exact note sequence on a keyboard.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: EPOCH,
  resetUtcHour: 23,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = parsed.grid.map(rowToAscii).filter((r) => r.length >= 4 && r.length <= 16);
    if (rows.length === 0) return "";
    const tag = parsed.won ? String(Math.max(1, Math.round(parsed.score))) : "X";
    const level = Math.min(3, Math.max(1, Number(parsed.metadata?.level ?? 1)));
    const clues = Math.max(0, Number(parsed.metadata?.clues ?? 0));
    return `rfd${tag}:${level}c${clues}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const attempts = won ? Number.parseInt(m[1]!, 10) : 0;
    const level = Number.parseInt(m[2]!, 10);
    const clues = Number.parseInt(m[3]!, 10);
    const rows = m[4]!
      .split("/")
      .map((r) => [...r].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(""));
    const attemptsLabel = won
      ? `${attempts} ${attempts === 1 ? "attempt" : "attempts"}`
      : "X";
    return {
      summaryLabel: attemptsLabel,
      grid: rows,
      metadata: {
        won,
        attempts: won ? attempts : rows.length,
        level,
        clues,
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const lm = text.match(LVL_RE);
    if (!hm || !lm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const level = Math.min(
      3,
      Math.max(1, [...lm[1]!.replace(/\uFE0F/g, "")].length),
    );
    const sm = text.match(STATS_RE);
    const clues = sm?.[2] ? Number.parseInt(sm[2], 10) : 0;

    const gridAscii = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l))
      .map(rowToAscii);
    if (gridAscii.length === 0) return null;

    const lastRow = gridAscii[gridAscii.length - 1]!;
    const won = /^B+$/.test(lastRow);
    const attempts = sm?.[1]
      ? Number.parseInt(sm[1], 10)
      : gridAscii.length;
    if (!Number.isFinite(attempts) || attempts < 1) return null;
    const score = won ? attempts : Math.max(attempts, 7);
    const summaryLabel = won
      ? `${attempts} ${attempts === 1 ? "attempt" : "attempts"}`
      : "X";
    const canonicalGrid = gridAscii.map((r) =>
      [...r].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(""),
    );

    const base: NotationEncodeInput = {
      gameSlug: "riffdle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel,
      grid: canonicalGrid,
      metadata: { won, attempts, level, clues },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
