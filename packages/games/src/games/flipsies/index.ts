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

const FLIPSIES_HEADER_RE =
  /^flipsies\s+no\.\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*[·•\-–—]\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*pts(?:\s*[·•\-–—]\s*[^\n]+)?$/im;
const FLIPSIES_ROUND_LINE_RE = /^([🟪🟩🟨🟥])\s+\S+.*(?:\d+|missed)/iu;
const FLIPSIES_COMPACT_ROW_RE = /^[🟪🟩🟨🟥]{1,10}$/u;
const FLIPSIES_NOTATION_RE = /^f(\d{1,4}):([PGYR]{1,10})$/;

const FLIPSIES_EPOCH = "2026-09-26";

const FL_TO_ASCII: Record<string, string> = {
  "🟪": "P",
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
};

const ASCII_TO_FL: Record<string, string> = {
  P: "🟪",
  G: "🟩",
  Y: "🟨",
  R: "🟥",
};

function sanitizeRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

export const flipsiesGame: GameDefinition = {
  slug: "flipsies",
  name: "Flipsies",
  url: "https://www.flipsies.dev/",
  accentColor: "#7b3fe4",
  icon: "🍳",
  description:
    "Flip 5 daily objects cleanly onto the target for the highest total point score.",
  direction: "higher_better",
  maxScore: 2000,
  epochDate: FLIPSIES_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawRow = parsed.grid[0];
    if (!rawRow) return "";
    const cleaned = sanitizeRow(rawRow);
    const encoded = encodeTokenRows([cleaned], FL_TO_ASCII);
    if (!/^[PGYR]{1,10}$/.test(encoded)) return "";
    const points = Math.max(0, Math.min(5000, Math.round(parsed.score)));
    return `f${points}:${encoded}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(FLIPSIES_NOTATION_RE);
    if (!match) return null;

    const points = Number.parseInt(match[1]!, 10);
    if (points < 0 || points > 5000) return null;

    const grid = decodeTokenRows(match[2]!, ASCII_TO_FL);
    if (!grid || grid.length !== 1) return null;

    return {
      summaryLabel: `${points.toLocaleString("en-US")} pts`,
      grid,
      metadata: { points },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(FLIPSIES_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (puzzleNumber <= 0) return null;

    const points = parseFormattedInt(headerMatch[2]!);
    if (points < 0 || points > 5000) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const roundSquares: string[] = [];
    let compactRow: string | null = null;

    for (const line of lines) {
      const rm = line.match(FLIPSIES_ROUND_LINE_RE);
      if (rm) {
        roundSquares.push(rm[1]!);
        continue;
      }
      const cleaned = sanitizeRow(line);
      if (!compactRow && FLIPSIES_COMPACT_ROW_RE.test(cleaned)) {
        compactRow = cleaned;
      }
    }

    const row =
      roundSquares.length > 0 ? roundSquares.join("") : (compactRow ?? "");
    if (!row || row.length > 10) return null;
    const asciiCheck = encodeTokenRows([row], FL_TO_ASCII);
    if (!/^[PGYR]{1,10}$/.test(asciiCheck)) return null;

    const puzzleDate = getPuzzleDateFromEpoch(FLIPSIES_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "flipsies",
      puzzleNumber,
      puzzleDate,
      score: points,
      maxScore: 2000,
      won: points > 0,
      summaryLabel: `${points.toLocaleString("en-US")} pts`,
      grid: [row],
      metadata: { points },
    };

    const notation = this.encodeNotation(base);
    if (!FLIPSIES_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
