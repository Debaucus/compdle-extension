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

const JUXTASTAT_REJECT_RE = /\b(?:Retrostat|Infinite|Custom\s+Quiz)\b|\/∞/iu;
const JUXTASTAT_HEADER_RE = /^Juxtastat\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([0-5])\/5\b/im;
const JUXTASTAT_ROW_RE = /^[🟩🟦✅🟥🟧❌⬛⬜]{5}$/u;
const JUXTASTAT_NOTATION_RE = /^j([0-5])\/5:([GR]{5})$/;

const JUXTASTAT_EPOCH = "2023-09-02";

const JX_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟦": "G",
  "✅": "G",
  "🟥": "R",
  "🟧": "R",
  "❌": "R",
  "⬛": "R",
  "⬜": "R",
};

const ASCII_TO_JX: Record<string, string> = {
  G: "🟩",
  R: "🟥",
};

function sanitizeRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

function countGreen(asciiRow: string): number {
  let count = 0;
  for (const ch of asciiRow) {
    if (ch === "G") count += 1;
  }
  return count;
}

export const juxtastatGame: GameDefinition = {
  slug: "juxtastat",
  name: "Juxtastat",
  url: "https://urbanstats.org/quiz.html",
  accentColor: "#16a34a",
  icon: "📊",
  description:
    "Compare 5 pairs of geographic regions on real-world urban statistics each day.",
  direction: "higher_better",
  maxScore: 5,
  epochDate: JUXTASTAT_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawRow = parsed.grid[0];
    if (!rawRow) return "";
    const cleaned = sanitizeRow(rawRow);
    const encoded = encodeTokenRows([cleaned], JX_TO_ASCII);
    if (!/^[GR]{5}$/.test(encoded)) return "";
    const correct = Math.max(0, Math.min(5, Math.round(parsed.score)));
    if (countGreen(encoded) !== correct) return "";
    return `j${correct}/5:${encoded}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(JUXTASTAT_NOTATION_RE);
    if (!match) return null;

    const correct = Number.parseInt(match[1]!, 10);
    const ascii = match[2]!;
    if (countGreen(ascii) !== correct) return null;

    const grid = decodeTokenRows(ascii, ASCII_TO_JX);
    if (!grid || grid.length !== 1) return null;

    return {
      summaryLabel: `${correct}/5`,
      grid,
      metadata: { correct },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (JUXTASTAT_REJECT_RE.test(text)) return null;

    const headerMatch = text.match(JUXTASTAT_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (puzzleNumber <= 0) return null;

    const correct = Number.parseInt(headerMatch[2]!, 10);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);

    let asciiRow: string | null = null;
    for (const line of lines) {
      const cleaned = sanitizeRow(line);
      if (JUXTASTAT_ROW_RE.test(cleaned)) {
        const candidate = encodeTokenRows([cleaned], JX_TO_ASCII);
        if (/^[GR]{5}$/.test(candidate) && countGreen(candidate) === correct) {
          asciiRow = candidate;
          break;
        }
      }
    }
    if (!asciiRow) return null;

    const canonicalGrid = decodeTokenRows(asciiRow, ASCII_TO_JX);
    if (!canonicalGrid || canonicalGrid.length !== 1) return null;

    const puzzleDate = getPuzzleDateFromEpoch(JUXTASTAT_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "juxtastat",
      puzzleNumber,
      puzzleDate,
      score: correct,
      maxScore: 5,
      won: correct > 0,
      summaryLabel: `${correct}/5`,
      grid: canonicalGrid,
      metadata: { correct },
    };

    const notation = this.encodeNotation(base);
    if (!JUXTASTAT_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
