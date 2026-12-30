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

const SPELLCHECK_HEADER_RE = /^Spellcheck\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/i;
const SPELLCHECK_SITE_RE = /\bspellcheck\.xyz\b/i;
const SPELLCHECK_NUM_RE = /#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/;
const SPELLCHECK_ROW_RE = /^[🟩🟨🟥⬛⬜⭐]{4,5}$/u;
const SPELLCHECK_NOTATION_RE =
  /^c(\d+)\/(\d+):([GYRBWS]{4,5}(?:\/[GYRBWS]{4,5}){0,2})$/;

const SPELLCHECK_EPOCH = "2023-03-01";

const SP_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
  "⬛": "B",
  "⬜": "W",
  "⭐": "S",
};

const ASCII_TO_SP: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
  B: "⬛",
  W: "⬜",
  S: "⭐",
};

function sanitizeRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

function countRowStats(grid: readonly string[]): {
  correct: number;
  total: number;
} {
  let correct = 0;
  let total = 0;
  for (const row of grid) {
    for (const ch of row) {
      total += 1;
      if (ch === "🟩" || ch === "⭐") {
        correct += 1;
      }
    }
  }
  return { correct, total };
}

export const spellcheckGame: GameDefinition = {
  slug: "spellcheck",
  name: "Spellcheck",
  url: "https://spellcheck.xyz/",
  accentColor: "#3b82f6",
  icon: "🐝",
  description:
    "Spell daily audio word prompts across escalating difficulty levels.",
  direction: "higher_better",
  maxScore: 15,
  epochDate: SPELLCHECK_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const cleanedGrid = parsed.grid.map(sanitizeRow);
    const rows = encodeTokenRows(cleanedGrid, SP_TO_ASCII);
    const { correct, total } = countRowStats(cleanedGrid);
    return `c${correct}/${total}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(SPELLCHECK_NOTATION_RE);
    if (!match) return null;

    const correct = Number.parseInt(match[1]!, 10);
    const total = Number.parseInt(match[2]!, 10);
    const grid = decodeTokenRows(match[3]!, ASCII_TO_SP);
    if (!grid || grid.length === 0 || grid.length > 3) return null;

    const stats = countRowStats(grid);
    if (stats.correct !== correct || stats.total !== total) return null;

    return {
      summaryLabel: `${correct}/${total}`,
      grid,
      metadata: { correct, total },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let puzzleNumber: number | null = null;
    for (const line of lines) {
      const m = line.match(SPELLCHECK_HEADER_RE);
      if (m) {
        puzzleNumber = parseFormattedInt(m[1]!);
        break;
      }
    }
    if (puzzleNumber === null && SPELLCHECK_SITE_RE.test(text)) {
      const m = text.match(SPELLCHECK_NUM_RE);
      if (m) puzzleNumber = parseFormattedInt(m[1]!);
    }
    if (puzzleNumber === null || !Number.isFinite(puzzleNumber)) return null;

    const grid: string[] = [];
    for (const line of lines) {
      const cleaned = sanitizeRow(line);
      if (!SPELLCHECK_ROW_RE.test(cleaned)) continue;
      const encoded = encodeTokenRows([cleaned], SP_TO_ASCII);
      const canonical = decodeTokenRows(encoded, ASCII_TO_SP);
      if (canonical && canonical.length === 1) {
        grid.push(canonical[0]!);
      }
      if (grid.length === 3) break;
    }
    if (grid.length === 0) return null;

    const { correct, total } = countRowStats(grid);
    const base: NotationEncodeInput = {
      gameSlug: "spellcheck",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(SPELLCHECK_EPOCH, puzzleNumber),
      score: correct,
      maxScore: total,
      won: correct > 0,
      summaryLabel: `${correct}/${total}`,
      grid,
      metadata: { correct, total },
    };
    const notation = this.encodeNotation(base);
    if (!SPELLCHECK_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
