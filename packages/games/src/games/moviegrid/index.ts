import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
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

const MOVIEGRID_HINT_RE =
  /\bMovie\s+Grid\s+-|\bMovieGrid\s+Game!|moviegrid\.io/i;
const MOVIEGRID_SCORE_RE = /\bScore:\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+)(?:[.,]\d+)?)/i;
const MOVIEGRID_ROW_RE = /^[🟩⬜⬛]{3}$/u;
const MOVIEGRID_NOTATION_RE =
  /^s(\d+(?:\.\d+)?):c([0-9]):([GW]{3}\/[GW]{3}\/[GW]{3})$/;

// Movie Grid daily epoch
const MOVIEGRID_EPOCH = "2023-07-10";

const MG_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "⬜": "W",
  "⬛": "W",
};

const ASCII_TO_MG: Record<string, string> = {
  G: "🟩",
  W: "⬜",
};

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

function summarizeMovieGrid(score: number, correct: number): string {
  return `${formatScoreValue(score)} (${correct}/9)`;
}

function countCorrect(grid: readonly string[]): number {
  let correct = 0;
  for (const row of grid) {
    for (const ch of row) {
      if (ch === "🟩") correct += 1;
    }
  }
  return correct;
}

export const moviegridGame: GameDefinition = {
  slug: "moviegrid",
  name: "Movie Grid",
  url: "https://moviegrid.io/",
  accentColor: "#f59e0b",
  icon: "🎬",
  description:
    "Fill a 3×3 grid with movies matching both row and column criteria.",
  direction: "higher_better",
  maxScore: 900,
  epochDate: MOVIEGRID_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const cleanedGrid = parsed.grid.map(sanitizeRow);
    const rows = encodeTokenRows(cleanedGrid, MG_TO_ASCII);
    const decoded = decodeTokenRows(rows, ASCII_TO_MG);
    const correct =
      typeof parsed.metadata.correct === "number"
        ? parsed.metadata.correct
        : countCorrect(decoded ?? cleanedGrid);
    const score = roundScore(Math.max(0, parsed.score));
    return `s${score}:c${correct}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(MOVIEGRID_NOTATION_RE);
    if (!match) return null;

    const score = roundScore(Number.parseFloat(match[1]!));
    const correct = Number.parseInt(match[2]!, 10);
    const grid = decodeTokenRows(match[3]!, ASCII_TO_MG);
    if (!grid || grid.length !== 3) return null;
    if (countCorrect(grid) !== correct) return null;

    return {
      summaryLabel: summarizeMovieGrid(score, correct),
      grid,
      metadata: {
        points: score,
        correct,
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!MOVIEGRID_HINT_RE.test(text)) return null;

    const puzzleDate = parseDateFromText(text);
    if (!puzzleDate) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const grid: string[] = [];
    for (const line of lines) {
      const cleaned = sanitizeRow(line);
      if (!MOVIEGRID_ROW_RE.test(cleaned)) continue;
      const encoded = encodeTokenRows([cleaned], MG_TO_ASCII);
      const canonical = decodeTokenRows(encoded, ASCII_TO_MG);
      if (canonical && canonical.length === 1) {
        grid.push(canonical[0]!);
      }
    }
    if (grid.length !== 3) return null;

    const correct = countCorrect(grid);
    const scoreMatch = text.match(MOVIEGRID_SCORE_RE);
    const parsedScore = scoreMatch
      ? parseFormattedFloat(scoreMatch[1]!)
      : null;
    const score =
      parsedScore !== null && Number.isFinite(parsedScore)
        ? roundScore(Math.max(0, parsedScore))
        : correct * 100;

    const puzzleNumber = getPuzzleNumberForDate(MOVIEGRID_EPOCH, puzzleDate);
    const base: NotationEncodeInput = {
      gameSlug: "moviegrid",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: Math.max(900, Math.ceil(score)),
      won: correct > 0,
      summaryLabel: summarizeMovieGrid(score, correct),
      grid,
      metadata: {
        points: score,
        correct,
      },
    };
    const notation = this.encodeNotation(base);
    if (!MOVIEGRID_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
