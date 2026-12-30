import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
import {
  getPuzzleNumberForDate,
  normalizeShareText,
  parseDateFromText,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const SCRANDLE_HINT_RE = /scrandle\.com|\bScrandle\b/i;
const SCRANDLE_NON_DAILY_RE = /\|\s*Practice\b|\bSuper\s+Scrandle\b/i;
const SCRANDLE_ROW_RE = /([🟩🟥⬜]{10})/u;
const SCRANDLE_SCORE_RE = /\b(\d{1,2})\s*\/\s*10\b/;
const SCRANDLE_DMY_RE = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/;
const SCRANDLE_NOTATION_RE = /^c(\d{1,2})\/10:([GRW]{10})$/;

const SCRANDLE_EPOCH = "2025-01-01";

const SC_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟥": "R",
  "⬜": "W",
};

const ASCII_TO_SC: Record<string, string> = {
  G: "🟩",
  R: "🟥",
  W: "⬜",
};

function stripVs(value: string): string {
  return value.replace(/\uFE0F/g, "");
}

function parseScrandleDate(text: string): string | null {
  const iso = parseDateFromText(text);
  if (iso) return iso;
  const dmy = text.match(SCRANDLE_DMY_RE);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (day > 12 && month >= 1 && month <= 12 && day <= 31) {
      const dt = new Date(Date.UTC(year, month - 1, day));
      if (
        dt.getUTCFullYear() === year &&
        dt.getUTCMonth() === month - 1 &&
        dt.getUTCDate() === day
      ) {
        return dt.toISOString().slice(0, 10);
      }
    }
  }
  return null;
}

function countGreen(row: string): number {
  let count = 0;
  for (const ch of row) {
    if (ch === "🟩") count += 1;
  }
  return count;
}

export const scrandleGame: GameDefinition = {
  slug: "scrandle",
  name: "Scrandle",
  url: "https://scrandle.com/",
  accentColor: "#22c55e",
  icon: "🥧",
  description:
    "Pick the higher-rated stadium scran across 10 daily head-to-head matchups.",
  direction: "higher_better",
  maxScore: 10,
  epochDate: SCRANDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawRow = parsed.grid[0];
    if (!rawRow) return "";
    const cleaned = stripVs(rawRow).replace(/[ \t]+/g, "");
    const rows = encodeTokenRows([cleaned], SC_TO_ASCII);
    const decoded = decodeTokenRows(rows, ASCII_TO_SC);
    const correct =
      typeof parsed.metadata.correct === "number"
        ? parsed.metadata.correct
        : countGreen(decoded?.[0] ?? cleaned);
    return `c${correct}/10:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(SCRANDLE_NOTATION_RE);
    if (!match) return null;

    const correct = Number.parseInt(match[1]!, 10);
    if (correct < 0 || correct > 10) return null;

    const grid = decodeTokenRows(match[2]!, ASCII_TO_SC);
    if (!grid || grid.length !== 1) return null;
    if (countGreen(grid[0]!) !== correct) return null;

    return {
      summaryLabel: `${correct}/10`,
      grid,
      metadata: { correct },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (SCRANDLE_NON_DAILY_RE.test(text)) return null;
    if (!SCRANDLE_HINT_RE.test(text)) return null;

    const puzzleDate = parseScrandleDate(text);
    if (!puzzleDate) return null;

    const stripped = stripVs(text);
    const rowMatch = stripped.match(SCRANDLE_ROW_RE);
    if (!rowMatch) return null;

    const encodedRow = encodeTokenRows([rowMatch[1]!], SC_TO_ASCII);
    const canonical = decodeTokenRows(encodedRow, ASCII_TO_SC);
    if (!canonical?.[0]) return null;

    const correct = countGreen(canonical[0]);
    const scoreMatch = stripped.match(SCRANDLE_SCORE_RE);
    if (scoreMatch && Number.parseInt(scoreMatch[1]!, 10) !== correct) {
      return null;
    }

    const puzzleNumber = getPuzzleNumberForDate(SCRANDLE_EPOCH, puzzleDate);
    const base: NotationEncodeInput = {
      gameSlug: "scrandle",
      puzzleNumber,
      puzzleDate,
      score: correct,
      maxScore: 10,
      won: correct > 0,
      summaryLabel: `${correct}/10`,
      grid: [canonical[0]],
      metadata: { correct },
    };
    const notation = this.encodeNotation(base);
    if (!SCRANDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
