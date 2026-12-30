import {
  getPuzzleNumberForDate,
  normalizeShareText,
  parseDateFromText,
  parseFormattedFloat,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// Daily share header includes explicit date (MM/DD/YYYY); launch #1 = 2024-01-01, epoch #0 = 2023-12-31
const MOVIESNAKE_EPOCH = "2023-12-31";

const HEADER_RE = /\bMovie\s+Snake\s*-\s*/i;
const SCORE_RE = /\bScore:\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+)(?:[.,]\d+)?)/i;
const ROW_RE = /^([🟩⬜⬛]{9})$/u;
const NOTATION_RE = /^ms(\d+(?:\.\d+)?):c([0-9]):([GW]{9})$/;

const EMOJI_TO_ASCII: Record<string, string> = { "🟩": "G", "⬜": "W", "⬛": "W" };
const ASCII_TO_EMOJI: Record<string, string> = { G: "🟩", W: "⬜" };

function sanitizeRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

function roundScore(value: number): number {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? Math.trunc(rounded) : rounded;
}

function formatScoreValue(score: number): string {
  return Number.isInteger(score)
    ? score.toLocaleString("en-US")
    : score.toLocaleString("en-US", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
}

function summarize(score: number, correct: number): string {
  return `${formatScoreValue(score)} (${correct}/9)`;
}

export const moviesnakeGame: GameDefinition = {
  slug: "moviesnake",
  name: "Movie Snake",
  url: "https://moviesnake.io/",
  accentColor: "#f59e0b",
  icon: "🐍",
  description:
    "Chain nine movies along a daily trivia snake matching adjacent criteria for rarity points.",
  direction: "higher_better",
  maxScore: 900,
  epochDate: MOVIESNAKE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const clean = sanitizeRow(parsed.grid[0] ?? "");
    const ascii = [...clean].map((c) => EMOJI_TO_ASCII[c] ?? "").join("");
    if (ascii.length !== 9) return "";
    const correct = [...ascii].filter((c) => c === "G").length;
    const score = roundScore(Math.max(0, parsed.score));
    return `ms${score}:c${correct}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = roundScore(Number.parseFloat(m[1]!));
    const correct = Number.parseInt(m[2]!, 10);
    const ascii = m[3]!;
    if ([...ascii].filter((c) => c === "G").length !== correct) return null;
    const row = [...ascii].map((c) => ASCII_TO_EMOJI[c] ?? "").join("");
    return {
      summaryLabel: summarize(score, correct),
      grid: [row],
      metadata: { points: score, correct },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!HEADER_RE.test(text)) return null;
    const puzzleDate = parseDateFromText(text);
    if (!puzzleDate) return null;

    const line = text.split("\n").map(sanitizeRow).find((l) => ROW_RE.test(l));
    if (!line) return null;
    const ascii = [...line].map((c) => EMOJI_TO_ASCII[c] ?? "").join("");
    if (ascii.length !== 9) return null;
    const correct = [...ascii].filter((c) => c === "G").length;
    const canonicalRow = [...ascii].map((c) => ASCII_TO_EMOJI[c] ?? "").join("");

    const sm = text.match(SCORE_RE);
    const parsedScore = sm ? parseFormattedFloat(sm[1]!) : null;
    const score =
      parsedScore !== null && Number.isFinite(parsedScore)
        ? roundScore(Math.max(0, parsedScore))
        : correct * 100;

    const puzzleNumber = getPuzzleNumberForDate(MOVIESNAKE_EPOCH, puzzleDate);
    const base: NotationEncodeInput = {
      gameSlug: "moviesnake",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: Math.max(900, Math.ceil(score)),
      won: correct > 0,
      summaryLabel: summarize(score, correct),
      grid: [canonicalRow],
      metadata: { points: score, correct },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
