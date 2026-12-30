import {
  decodeTokenRows,
  encodeTokenRows,
  sanitizePuzzleTitle,
} from "../../notation.js";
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

const STRANDS_HEADER_RE = /^Strands\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))/i;
const STRANDS_ROW_RE = /^[🔵🟡💡]+$/u;
const STRANDS_NOTATION_RE = /^[BYH]+(?:\/[BYH]+)*$/;
// Strands #1 launched on 2024-03-04, so puzzle #0 epoch is 2024-03-03
const STRANDS_EPOCH = "2024-03-03";

const STRANDS_TO_ASCII: Record<string, string> = {
  "🔵": "B",
  "🟡": "Y",
  "💡": "H",
};

const ASCII_TO_STRANDS: Record<string, string> = {
  B: "🔵",
  Y: "🟡",
  H: "💡",
};

function summarizeStrands(hints: number): string {
  if (hints === 0) return "No hints";
  if (hints === 1) return "1 hint";
  return `${hints} hints`;
}

export const strandsGame: GameDefinition = {
  slug: "strands",
  name: "Strands",
  url: "https://www.nytimes.com/games/strands",
  accentColor: "#38bdf8",
  icon: "🧶",
  description: "Uncover hidden theme words and the spangram across the letter grid.",
  direction: "lower_better",
  maxScore: 10,
  epochDate: STRANDS_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    return encodeTokenRows(parsed.grid, STRANDS_TO_ASCII);
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1 || !STRANDS_NOTATION_RE.test(notation)) return null;
    const grid = decodeTokenRows(notation, ASCII_TO_STRANDS);
    if (!grid || grid.length === 0) return null;

    let hints = 0;
    let words = 0;
    for (const ch of notation) {
      if (ch === "H") hints += 1;
      else if (ch === "B" || ch === "Y") words += 1;
    }

    return {
      summaryLabel: summarizeStrands(hints),
      grid,
      metadata: { hints, words },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const headerMatch = lines[0]?.match(STRANDS_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);

    // Support both multi-line grid and single-line shares (e.g. `Strands #989 "Theme" 🟡🔵🔵🔵`)
    const grid = lines.filter((line) => STRANDS_ROW_RE.test(line));
    if (grid.length === 0) {
      const inlineMatch = text.match(/([🔵🟡💡]{2,})/u);
      if (inlineMatch) {
        grid.push(inlineMatch[1]!);
      }
    }
    if (grid.length === 0) return null;

    const tokens = grid.flatMap((row) => Array.from(row));
    const hints = tokens.filter((c) => c === "💡").length;
    const words = tokens.filter((c) => c === "🔵" || c === "🟡").length;
    const themeLine = lines.find((line) => /^[“"].+[”"]$/.test(line));
    const inlineThemeMatch = lines[0]?.match(/[“"]([^”"]+)[”"]/);
    const puzzleTitle = sanitizePuzzleTitle(themeLine ?? inlineThemeMatch?.[1]);

    const base: NotationEncodeInput = {
      gameSlug: "strands",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(STRANDS_EPOCH, puzzleNumber),
      score: hints,
      maxScore: 10,
      won: true,
      summaryLabel: summarizeStrands(hints),
      grid,
      metadata: {
        hints,
        words,
        ...(puzzleTitle ? { theme: puzzleTitle } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!STRANDS_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
      ...(puzzleTitle ? { puzzleTitle } : {}),
    };
  },
};
