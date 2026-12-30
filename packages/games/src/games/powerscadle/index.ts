import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
import {
  getPuzzleNumberForDate,
  normalizeShareText,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const POWERSCADLE_HEADER_RE =
  /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+Power\s*Scadle\s+Results:?$/im;
const POWERSCADLE_SCORE_RE =
  /^Score:\s*(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\(\d+%\))?$/im;
const POWERSCADLE_ROW_RE = /^[🟩🟨⬛🟥⬜]{1,20}$/u;
const POWERSCADLE_NOTATION_RE = /^ps(\d{1,2})\/(\d{1,2}):([GYBRW]{1,20})$/;

const POWERSCADLE_EPOCH = "2025-01-01";

const PS_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "⬛": "B",
  "🟥": "R",
  "⬜": "W",
};

const ASCII_TO_PS: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  B: "⬛",
  R: "🟥",
  W: "⬜",
};

function sanitizeRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

function parseUsDate(monthRaw: string, dayRaw: string, yearRaw: string): string | null {
  const month = Number.parseInt(monthRaw, 10);
  const day = Number.parseInt(dayRaw, 10);
  const year = Number.parseInt(yearRaw, 10);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 2020 || year > 2100) {
    return null;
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

export const powerscadleGame: GameDefinition = {
  slug: "powerscadle",
  name: "Powerscadle",
  url: "https://powerscadle.com/",
  accentColor: "#4f46e5",
  icon: "⚡",
  description:
    "Compare character power levels across 10 daily matchups.",
  direction: "higher_better",
  maxScore: 10,
  epochDate: POWERSCADLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawRow = parsed.grid[0];
    if (!rawRow) return "";
    const cleaned = sanitizeRow(rawRow);
    const encoded = encodeTokenRows([cleaned], PS_TO_ASCII);
    if (!/^[GYBRW]{1,20}$/.test(encoded)) return "";
    const total = encoded.length;
    const score = Math.max(0, Math.min(total, Math.round(parsed.score)));
    return `ps${score}/${total}:${encoded}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(POWERSCADLE_NOTATION_RE);
    if (!match) return null;

    const score = Number.parseInt(match[1]!, 10);
    const total = Number.parseInt(match[2]!, 10);
    const ascii = match[3]!;
    if (total < 1 || total > 20 || score < 0 || score > total || ascii.length !== total) {
      return null;
    }

    const grid = decodeTokenRows(ascii, ASCII_TO_PS);
    if (!grid || grid.length !== 1) return null;

    return {
      summaryLabel: `${score}/${total}`,
      grid,
      metadata: { correct: score, total },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(POWERSCADLE_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleDate = parseUsDate(
      headerMatch[1]!,
      headerMatch[2]!,
      headerMatch[3]!,
    );
    if (!puzzleDate) return null;

    const scoreMatch = text.match(POWERSCADLE_SCORE_RE);
    if (!scoreMatch) return null;

    const score = Number.parseInt(scoreMatch[1]!, 10);
    const total = Number.parseInt(scoreMatch[2]!, 10);
    if (total < 1 || total > 20 || score < 0 || score > total) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    let canonicalRow: string | null = null;
    for (const line of lines) {
      const cleaned = sanitizeRow(line);
      if (POWERSCADLE_ROW_RE.test(cleaned) && [...cleaned].length === total) {
        const encoded = encodeTokenRows([cleaned], PS_TO_ASCII);
        const decoded = decodeTokenRows(encoded, ASCII_TO_PS);
        if (decoded?.[0]) {
          canonicalRow = decoded[0];
          break;
        }
      }
    }
    if (!canonicalRow) return null;

    const puzzleNumber = getPuzzleNumberForDate(POWERSCADLE_EPOCH, puzzleDate);
    const base: NotationEncodeInput = {
      gameSlug: "powerscadle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: total,
      won: score > 0,
      summaryLabel: `${score}/${total}`,
      grid: [canonicalRow],
      metadata: { correct: score, total },
    };

    const notation = this.encodeNotation(base);
    if (!POWERSCADLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
