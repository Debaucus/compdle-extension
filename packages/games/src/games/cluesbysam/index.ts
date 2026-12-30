import { encodeTokenRows } from "../../notation.js";
import {
  formatDurationSeconds,
  getPuzzleNumberForDate,
  normalizeShareText,
  parseDateFromText,
  parseDurationSeconds,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const CLUESBYSAM_HINT_RE = /#?Clues\s*By\s*Sam\b|cluesbysam\.com/i;
const CLUESBYSAM_DIFFICULTY_RE = /\(([A-Za-z]+)\)/;
const CLUESBYSAM_LESS_THAN_MIN_RE = /\bin\s+less\s+than\s+(\d+)\s+minutes?\b/i;
const CLUESBYSAM_LESS_THAN_HR_RE = /\bin\s+less\s+than\s+(\d+)\s+hours?\b/i;
const CLUESBYSAM_IN_MIN_RE =
  /\bin\s+(\d+)\s+minutes?(?:\s+(?:and\s+)?(\d+)\s+seconds?)?\b/i;
const CLUESBYSAM_IN_CLOCK_RE = /\bin\s+(\d+:\d{2}(?::\d{2})?)\b/i;
const CLUESBYSAM_ROW_RE = /^[🟩🟨🟧🟥⬜⬛🟦🟢🟡🟠🔴🔵]{4,5}$/u;
const CLUESBYSAM_NOTATION_RE =
  /^([lt])(\d+)(?:@([A-Za-z]+))?:([GYORWKBgyorb]{4,5}(?:\/[GYORWKBgyorb]{4,5})*)$/;
// Clues by Sam daily archive epoch
const CLUESBYSAM_EPOCH = "2025-05-01";

const CLUESBYSAM_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟧": "O",
  "🟥": "R",
  "⬜": "W",
  "⬛": "K",
  "🟦": "B",
  "🟢": "g",
  "🟡": "y",
  "🟠": "o",
  "🔴": "r",
  "🔵": "b",
};

const ASCII_TO_CLUESBYSAM: Record<string, string> = Object.fromEntries(
  Object.entries(CLUESBYSAM_TO_ASCII).map(([k, v]) => [v, k]),
);

function decodeGridRows(encodedGrid: string): string[] | null {
  const rows: string[] = [];
  for (const encodedRow of encodedGrid.split("/")) {
    let row = "";
    for (const ch of encodedRow) {
      const emoji = ASCII_TO_CLUESBYSAM[ch];
      if (!emoji) return null;
      row += emoji;
    }
    rows.push(row);
  }
  return rows.length > 0 ? rows : null;
}

export const cluesbysamGame: GameDefinition = {
  slug: "cluesbysam",
  name: "Clues by Sam",
  url: "https://cluesbysam.com/",
  accentColor: "#16a34a",
  icon: "🕵️",
  description:
    "Deduce which suspects are innocent or criminal in this daily logic grid puzzle.",
  direction: "lower_better",
  maxScore: 3600,
  epochDate: CLUESBYSAM_EPOCH,
  notationVersion: 1,
  resetUtcHour: 5,
  encodeNotation(parsed: NotationEncodeInput): string {
    const encodedGrid = encodeTokenRows(parsed.grid, CLUESBYSAM_TO_ASCII);
    const difficulty =
      typeof parsed.metadata.difficulty === "string" &&
      /^[A-Za-z]+$/.test(parsed.metadata.difficulty)
        ? `@${parsed.metadata.difficulty}`
        : "";
    const lessThanMinutes = parsed.metadata.lessThanMinutes;
    if (typeof lessThanMinutes === "number" && lessThanMinutes > 0) {
      return `l${Math.round(lessThanMinutes)}${difficulty}:${encodedGrid}`;
    }
    const seconds =
      typeof parsed.metadata.seconds === "number"
        ? parsed.metadata.seconds
        : parsed.score;
    return `t${Math.max(0, Math.round(seconds))}${difficulty}:${encodedGrid}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(CLUESBYSAM_NOTATION_RE);
    if (!match) return null;

    const mode = match[1]!;
    const value = Number.parseInt(match[2]!, 10);
    const difficulty = match[3] || undefined;
    const encodedGrid = match[4]!;
    const grid = decodeGridRows(encodedGrid);
    if (!grid) return null;

    const summaryLabel =
      mode === "l" ? `<${value} min` : formatDurationSeconds(value);
    const seconds = mode === "l" ? value * 60 : value;

    return {
      summaryLabel,
      grid,
      metadata: {
        seconds,
        ...(mode === "l" ? { lessThanMinutes: value } : {}),
        ...(difficulty ? { difficulty } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!CLUESBYSAM_HINT_RE.test(text)) return null;

    const lines = text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const grid = lines.map(stripEmojiVariationSelectors).filter((line) => CLUESBYSAM_ROW_RE.test(line));
    if (grid.length === 0) return null;

    const headerLine = lines[0] ?? text;
    const puzzleDate = parseDateFromText(headerLine) ?? parseDateFromText(text);
    if (!puzzleDate) return null;

    let seconds: number | null = null;
    let lessThanMinutes: number | undefined;
    let summaryLabel = "";

    const lessThanMinMatch = text.match(CLUESBYSAM_LESS_THAN_MIN_RE);
    const lessThanHrMatch = text.match(CLUESBYSAM_LESS_THAN_HR_RE);
    const clockMatch = text.match(CLUESBYSAM_IN_CLOCK_RE);
    const inMinMatch = text.match(CLUESBYSAM_IN_MIN_RE);

    if (lessThanMinMatch) {
      lessThanMinutes = Number.parseInt(lessThanMinMatch[1]!, 10);
      seconds = lessThanMinutes * 60;
      summaryLabel = `<${lessThanMinutes} min`;
    } else if (lessThanHrMatch) {
      lessThanMinutes = Number.parseInt(lessThanHrMatch[1]!, 10) * 60;
      seconds = lessThanMinutes * 60;
      summaryLabel = `<${lessThanMinutes} min`;
    } else if (clockMatch) {
      const parsedSecs = parseDurationSeconds(clockMatch[1]!);
      if (parsedSecs !== null) {
        seconds = parsedSecs;
        summaryLabel = formatDurationSeconds(parsedSecs);
      }
    } else if (inMinMatch) {
      const mins = Number.parseInt(inMinMatch[1]!, 10);
      const secs = inMinMatch[2] ? Number.parseInt(inMinMatch[2], 10) : 0;
      seconds = mins * 60 + secs;
      summaryLabel = formatDurationSeconds(seconds);
    }

    if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) {
      return null;
    }

    const difficulty = headerLine.match(CLUESBYSAM_DIFFICULTY_RE)?.[1];
    const puzzleNumber = getPuzzleNumberForDate(CLUESBYSAM_EPOCH, puzzleDate);

    const base: NotationEncodeInput = {
      gameSlug: "cluesbysam",
      puzzleNumber,
      puzzleDate,
      score: seconds,
      maxScore: 3600,
      won: true,
      summaryLabel,
      grid,
      metadata: {
        seconds,
        ...(lessThanMinutes !== undefined ? { lessThanMinutes } : {}),
        ...(difficulty ? { difficulty } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!CLUESBYSAM_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
