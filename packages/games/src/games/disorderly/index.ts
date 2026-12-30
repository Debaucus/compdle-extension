import {
  getPuzzleNumberForDate,
  normalizeShareText,
  parseDateFromText,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const DISORDERLY_HEADER_RE =
  /^I\s+just\s+played\s+Disorderly!(?:\s*[-–—]\s*(.+))?$/im;
const DISORDERLY_HINT_RE =
  /I\s+just\s+played\s+Disorderly!|playdisorderly\.com/i;
const DISORDERLY_ROW_RE = /^([1-9])\uFE0F?\u20E3?\s+([🟢🔴🟩🟥\s]+)$/u;
const DISORDERLY_NOTATION_RE = /^g(\d{1,2})([wx]):([GR]+(?:\/[GR]+){2,8})$/;

const DISORDERLY_EPOCH = "2024-01-01";

function toAsciiRow(rawCells: string): string | null {
  const cleaned = rawCells.replace(/[\uFE0F\s]+/g, "");
  if (!cleaned) return null;
  let out = "";
  for (const ch of cleaned) {
    if (ch === "🟢" || ch === "🟩") out += "G";
    else if (ch === "🔴" || ch === "🟥") out += "R";
    else return null;
  }
  return out;
}

function formatGridRows(asciiRows: readonly string[]): string[] {
  return asciiRows.map((row, idx) => {
    const emojis = [...row].map((c) => (c === "G" ? "🟢" : "🔴")).join(" ");
    return `${idx + 1}\uFE0F\u20E3 ${emojis}`;
  });
}

function formatDisorderlySummary(guesses: number, won: boolean): string {
  const unit = guesses === 1 ? "guess" : "guesses";
  return won ? `${guesses} ${unit}` : `X (${guesses} ${unit})`;
}

export const disorderlyGame: GameDefinition = {
  slug: "disorderly",
  name: "Disorderly",
  url: "https://playdisorderly.com/",
  accentColor: "#6366f1",
  icon: "🔢",
  description:
    "Put the daily list of items into the right order in as few guesses as possible.",
  direction: "lower_better",
  maxScore: 10,
  epochDate: DISORDERLY_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const asciiRows: string[] = [];
    for (const row of parsed.grid) {
      const m = row.match(DISORDERLY_ROW_RE);
      const ascii = toAsciiRow(m ? m[2]! : row);
      if (!ascii) return "";
      asciiRows.push(ascii);
    }
    if (asciiRows.length < 3 || asciiRows.length > 9) return "";
    const guesses = Math.max(1, Math.min(20, Math.round(parsed.score)));
    const flag = parsed.won ? "w" : "x";
    return `g${guesses}${flag}:${asciiRows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(DISORDERLY_NOTATION_RE);
    if (!match) return null;

    const guesses = Number.parseInt(match[1]!, 10);
    if (guesses < 1 || guesses > 20) return null;

    const won = match[2] === "w";
    const asciiRows = match[3]!.split("/");
    if (asciiRows.length < 3 || asciiRows.length > 9) return null;
    if (asciiRows.some((row) => row.length !== guesses)) return null;

    return {
      summaryLabel: formatDisorderlySummary(guesses, won),
      grid: formatGridRows(asciiRows),
      metadata: { guesses },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!DISORDERLY_HINT_RE.test(text)) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const headerMatch = text.match(DISORDERLY_HEADER_RE);
    if (!headerMatch && !/playdisorderly\.com/i.test(text)) return null;
    const rawPrompt = headerMatch?.[1]?.trim();
    const puzzleTitle = rawPrompt ? rawPrompt : undefined;

    const asciiRows: string[] = [];
    for (const line of lines) {
      const rowMatch = line.match(DISORDERLY_ROW_RE);
      if (!rowMatch) continue;
      const ascii = toAsciiRow(rowMatch[2]!);
      if (!ascii) return null;
      asciiRows.push(ascii);
    }

    if (asciiRows.length < 3 || asciiRows.length > 9) return null;
    const guesses = asciiRows[0]!.length;
    if (guesses < 1 || guesses > 20) return null;
    if (asciiRows.some((row) => row.length !== guesses)) return null;

    const won = asciiRows.every((row) => row.endsWith("G"));
    const puzzleDate =
      parseDateFromText(text) ??
      options?.fallbackDate ??
      new Date().toISOString().slice(0, 10);
    const puzzleNumber = getPuzzleNumberForDate(DISORDERLY_EPOCH, puzzleDate);

    const grid = formatGridRows(asciiRows);
    const base: NotationEncodeInput = {
      gameSlug: "disorderly",
      puzzleNumber,
      puzzleDate,
      ...(puzzleTitle ? { puzzleTitle } : {}),
      score: guesses,
      maxScore: 10,
      won,
      summaryLabel: formatDisorderlySummary(guesses, won),
      grid,
      metadata: { guesses },
    };

    const notation = this.encodeNotation(base);
    if (!DISORDERLY_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
