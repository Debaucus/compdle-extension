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
const MOVIEPYRAMID_EPOCH = "2023-12-31";

const HEADER_RE = /\bMovie\s+Pyramid\s*-\s*/i;
const SCORE_RE = /\bScore:\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+)(?:[.,]\d+)?)/i;
const ROW_RE = /^[🟩⬜⬛]+$/u;
const NOTATION_RE = /^mp(\d+(?:\.\d+)?):c(\d{1,2}):([GW]\/[GW]{2}\/[GW]{3}\/[GW]{4})$/;

const EMOJI_TO_ASCII: Record<string, string> = { "🟩": "G", "⬜": "W", "⬛": "W" };
const ASCII_TO_EMOJI: Record<string, string> = { G: "🟩", W: "⬜" };
const ROW_PADS = ["        ", "     ", "   ", " "] as const;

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
  return `${formatScoreValue(score)} (${correct}/10)`;
}

function buildGrid(rowsAscii: readonly string[]): string[] {
  return rowsAscii.map((r, i) => {
    const emoji = [...r].map((c) => ASCII_TO_EMOJI[c] ?? "").join("");
    return `${ROW_PADS[i] ?? ""}${emoji}`;
  });
}

export const moviepyramidGame: GameDefinition = {
  slug: "moviepyramid",
  name: "Movie Pyramid",
  url: "https://moviepyramid.io/",
  accentColor: "#f59e0b",
  icon: "🔺",
  description:
    "Fill a 10-slot movie trivia pyramid matching each clue from the base to the peak.",
  direction: "higher_better",
  maxScore: 1000,
  epochDate: MOVIEPYRAMID_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rowsAscii = parsed.grid.map((line) => {
      const clean = sanitizeRow(line);
      return [...clean].map((c) => EMOJI_TO_ASCII[c] ?? "").join("");
    });
    if (
      rowsAscii.length !== 4 ||
      rowsAscii[0]!.length !== 1 ||
      rowsAscii[1]!.length !== 2 ||
      rowsAscii[2]!.length !== 3 ||
      rowsAscii[3]!.length !== 4
    ) {
      return "";
    }
    const correct = rowsAscii.join("").split("").filter((c) => c === "G").length;
    const score = roundScore(Math.max(0, parsed.score));
    return `mp${score}:c${correct}:${rowsAscii.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = roundScore(Number.parseFloat(m[1]!));
    const correct = Number.parseInt(m[2]!, 10);
    const rowsAscii = m[3]!.split("/");
    const actualCorrect = rowsAscii.join("").split("").filter((c) => c === "G").length;
    if (actualCorrect !== correct) return null;
    return {
      summaryLabel: summarize(score, correct),
      grid: buildGrid(rowsAscii),
      metadata: { points: score, correct },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!HEADER_RE.test(text)) return null;
    const puzzleDate = parseDateFromText(text);
    if (!puzzleDate) return null;

    const rowsAscii = text
      .split("\n")
      .map(sanitizeRow)
      .filter((line) => ROW_RE.test(line))
      .map((line) => [...line].map((c) => EMOJI_TO_ASCII[c] ?? "").join(""));
    if (
      rowsAscii.length !== 4 ||
      rowsAscii[0]!.length !== 1 ||
      rowsAscii[1]!.length !== 2 ||
      rowsAscii[2]!.length !== 3 ||
      rowsAscii[3]!.length !== 4
    ) {
      return null;
    }

    const correct = rowsAscii.join("").split("").filter((c) => c === "G").length;
    const sm = text.match(SCORE_RE);
    const parsedScore = sm ? parseFormattedFloat(sm[1]!) : null;
    const score =
      parsedScore !== null && Number.isFinite(parsedScore)
        ? roundScore(Math.max(0, parsedScore))
        : correct * 100;

    const puzzleNumber = getPuzzleNumberForDate(MOVIEPYRAMID_EPOCH, puzzleDate);
    const base: NotationEncodeInput = {
      gameSlug: "moviepyramid",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: Math.max(1000, Math.ceil(score)),
      won: correct > 0,
      summaryLabel: summarize(score, correct),
      grid: buildGrid(rowsAscii),
      metadata: { points: score, correct },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
