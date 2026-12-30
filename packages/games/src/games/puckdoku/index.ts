import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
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

const PUCKDOKU_HEADER_RE =
  /^Puckdoku\s+(?:Game\s+)?#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*[-–—]\s*(\d+)\/(\d+)(?:🏆)?:?/iu;
const PUCKDOKU_UNIQUENESS_RE =
  /\b(\d+)\s+Uniqueness\b|\bUniqueness:\s*(\d+)\b/i;
const PUCKDOKU_ROW_RE = /^[🟩⬜⬛]{3}$/u;
const PUCKDOKU_NOTATION_RE =
  /^c([0-9])\/9:([GW]{3}\/[GW]{3}\/[GW]{3})(?:u(\d+))?$/;

// Verified against live puckdoku.com: 2026-12-12 = Game 1259, so puzzle #0 epoch is 2023-07-02
const PUCKDOKU_EPOCH = "2023-07-02";

const PK_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "⬜": "W",
  "⬛": "W",
};

const ASCII_TO_PK: Record<string, string> = {
  G: "🟩",
  W: "⬜",
};

function sanitizeRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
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

function summarizePuckdoku(correct: number, uniqueness?: number): string {
  return uniqueness !== undefined
    ? `${correct}/9 (${uniqueness} Uniq)`
    : `${correct}/9`;
}

export const puckdokuGame: GameDefinition = {
  slug: "puckdoku",
  name: "Puckdoku",
  url: "https://www.puckdoku.com/",
  accentColor: "#06b6d4",
  icon: "🏒",
  description:
    "Fill a 3×3 NHL trivia grid with unique players matching each row and column.",
  direction: "higher_better",
  maxScore: 9,
  epochDate: PUCKDOKU_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const cleanedGrid = parsed.grid.map(sanitizeRow);
    const rows = encodeTokenRows(cleanedGrid, PK_TO_ASCII);
    const decoded = decodeTokenRows(rows, ASCII_TO_PK);
    const correct =
      typeof parsed.metadata.correct === "number"
        ? parsed.metadata.correct
        : countCorrect(decoded ?? cleanedGrid);
    const uniqueness =
      typeof parsed.metadata.uniqueness === "number"
        ? `u${Math.max(0, Math.round(parsed.metadata.uniqueness))}`
        : "";
    return `c${correct}/9:${rows}${uniqueness}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(PUCKDOKU_NOTATION_RE);
    if (!match) return null;

    const correct = Number.parseInt(match[1]!, 10);
    const grid = decodeTokenRows(match[2]!, ASCII_TO_PK);
    if (!grid || grid.length !== 3) return null;
    if (countCorrect(grid) !== correct) return null;

    const uniqueness =
      match[3] !== undefined ? Number.parseInt(match[3], 10) : undefined;
    const metadata: Record<string, unknown> = { correct };
    if (uniqueness !== undefined) {
      metadata.uniqueness = uniqueness;
    }

    return {
      summaryLabel: summarizePuckdoku(correct, uniqueness),
      grid,
      metadata,
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let headerMatch: RegExpMatchArray | null = null;
    let headerIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i]?.match(PUCKDOKU_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const headerCorrect = Number.parseInt(headerMatch[2]!, 10);
    const total = Number.parseInt(headerMatch[3]!, 10);
    if (total !== 9 || headerCorrect < 0 || headerCorrect > 9) return null;

    const grid: string[] = [];
    for (const line of lines.slice(headerIdx + 1)) {
      const cleaned = sanitizeRow(line);
      if (!PUCKDOKU_ROW_RE.test(cleaned)) continue;
      const encoded = encodeTokenRows([cleaned], PK_TO_ASCII);
      const canonical = decodeTokenRows(encoded, ASCII_TO_PK);
      if (canonical && canonical.length === 1) {
        grid.push(canonical[0]!);
      }
      if (grid.length === 3) break;
    }
    if (grid.length !== 3) return null;

    const correct = countCorrect(grid);
    if (correct !== headerCorrect) return null;

    const uniqMatch = text.match(PUCKDOKU_UNIQUENESS_RE);
    const rawUniq = uniqMatch?.[1] ?? uniqMatch?.[2];
    const uniqueness =
      rawUniq !== undefined ? Number.parseInt(rawUniq, 10) : undefined;

    const metadata: Record<string, unknown> = { correct };
    if (uniqueness !== undefined) {
      metadata.uniqueness = uniqueness;
    }

    const base: NotationEncodeInput = {
      gameSlug: "puckdoku",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(PUCKDOKU_EPOCH, puzzleNumber),
      score: correct,
      maxScore: total,
      won: correct > 0,
      summaryLabel: summarizePuckdoku(correct, uniqueness),
      grid,
      metadata,
    };
    const notation = this.encodeNotation(base);
    if (!PUCKDOKU_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
