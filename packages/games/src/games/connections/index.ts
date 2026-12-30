import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
import {
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseFormattedInt,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  ComparableScore,
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const CONNECTIONS_TITLE_RE = /^Connections(?:\s+Puzzle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+)))?$/i;
const PUZZLE_LINE_RE = /^Puzzle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))$/i;
const CONNECTIONS_ROW_RE = /^[🟨🟩🟦🟪]{4}$/u;
const CONNECTIONS_NOTATION_RE = /^[YGBP]{4}(?:\/[YGBP]{4})*$/;
// Puzzle #1 launched on 2023-06-12, so puzzle #0 epoch is 2023-06-11
const CONNECTIONS_EPOCH = "2023-06-11";

const CONN_TO_ASCII: Record<string, string> = {
  "🟨": "Y",
  "🟩": "G",
  "🟦": "B",
  "🟪": "P",
};

const ASCII_TO_CONN: Record<string, string> = {
  Y: "🟨",
  G: "🟩",
  B: "🟦",
  P: "🟪",
};

function isUniformRow(row: string): boolean {
  const chars = Array.from(row);
  return chars.length === 4 && chars.every((c) => c === chars[0]);
}

function summarizeConnections(
  won: boolean,
  mistakes: number,
  solvedCategories: number,
): string {
  if (!won) return `X (${solvedCategories}/4)`;
  if (mistakes === 0) return "Perfect (0 mistakes)";
  return `${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"}`;
}

function getSolvedCategories(entry: ComparableScore): number {
  if (!entry.notation) return -1;
  const decoded = connectionsGame.decodeNotation(
    entry.notation,
    entry.notationVersion ?? 1,
  );
  return typeof decoded?.metadata.solvedCategories === "number"
    ? decoded.metadata.solvedCategories
    : -1;
}

export const connectionsGame: GameDefinition = {
  slug: "connections",
  name: "Connections",
  url: "https://www.nytimes.com/games/connections",
  accentColor: "#b4a8ff",
  icon: "🟪",
  description: "Group 16 words into 4 hidden categories with at most 4 mistakes.",
  direction: "lower_better",
  maxScore: 4,
  epochDate: CONNECTIONS_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    return encodeTokenRows(parsed.grid, CONN_TO_ASCII);
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1 || !CONNECTIONS_NOTATION_RE.test(notation)) return null;
    const grid = decodeTokenRows(notation, ASCII_TO_CONN);
    if (!grid || grid.length === 0) return null;

    const solvedCategories = grid.filter(isUniformRow).length;
    const mistakes = grid.length - solvedCategories;
    const won = solvedCategories === 4 && mistakes <= 3;
    const reverseRainbow =
      won && mistakes === 0 && notation === "PPPP/BBBB/GGGG/YYYY";

    return {
      summaryLabel: summarizeConnections(won, mistakes, solvedCategories),
      grid,
      metadata: {
        mistakes,
        solvedCategories,
        reverseRainbow,
      },
    };
  },
  compareScores(a: ComparableScore, b: ComparableScore): number {
    if (!a.won && !b.won) {
      const aSolved = getSolvedCategories(a);
      const bSolved = getSolvedCategories(b);
      if (aSolved !== bSolved) return bSolved - aSolved;
    }
    return a.score - b.score;
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length < 3) return null;

    const titleMatch = lines[0]?.match(CONNECTIONS_TITLE_RE);
    if (!titleMatch) return null;

    let puzzleNumber: number | null = titleMatch[1]
      ? parseFormattedInt(titleMatch[1])
      : null;
    let gridStartIndex = 1;

    if (puzzleNumber === null) {
      const puzzleMatch = lines[1]?.match(PUZZLE_LINE_RE);
      if (!puzzleMatch) return null;
      puzzleNumber = parseFormattedInt(puzzleMatch[1]!);
      gridStartIndex = 2;
    }

    const grid = lines
      .slice(gridStartIndex)
      .map(stripEmojiVariationSelectors)
      .filter((line) => CONNECTIONS_ROW_RE.test(line));
    if (grid.length === 0) return null;

    const solvedCategories = grid.filter(isUniformRow).length;
    const mistakes = grid.length - solvedCategories;
    const won = solvedCategories === 4 && mistakes <= 3;
    const reverseRainbow =
      won &&
      mistakes === 0 &&
      grid.join("|") === "🟪🟪🟪🟪|🟦🟦🟦🟦|🟩🟩🟩🟩|🟨🟨🟨🟨";

    const base: NotationEncodeInput = {
      gameSlug: "connections",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(CONNECTIONS_EPOCH, puzzleNumber),
      score: mistakes,
      maxScore: 4,
      won,
      summaryLabel: summarizeConnections(won, mistakes, solvedCategories),
      grid,
      metadata: {
        mistakes,
        solvedCategories,
        reverseRainbow,
      },
    };
    const notation = this.encodeNotation(base);
    if (!CONNECTIONS_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
