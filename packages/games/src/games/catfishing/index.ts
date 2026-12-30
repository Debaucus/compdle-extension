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

const CATFISHING_HINT_RE = /\bcatfishing(?:\.net)?\b/i;
const CATFISHING_SCORE_RE =
  /#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*(?:[-–—:]|\s)\s*(\d+(?:\.5)?)\s*\/\s*10\b/i;
const CATFISHING_ROW_RE = /^[🐈🐟🥚]+$/u;
const CATFISHING_NOTATION_RE = /^(\d+(?:\.5)?):([CFE]{5}\/[CFE]{5})$/;
// Catfishing #1 launched on 2024-06-24, so puzzle #0 epoch is 2024-06-23
const CATFISHING_EPOCH = "2024-06-23";

const CATFISHING_TO_ASCII: Record<string, string> = {
  "🐈": "C",
  "🐟": "F",
  "🥚": "E",
};

const ASCII_TO_CATFISHING: Record<string, string> = {
  C: "🐈",
  F: "🐟",
  E: "🥚",
};

function sanitizeCatfishingRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

function formatCatfishingPoints(points: number): string {
  return Number.isInteger(points) ? String(points) : points.toFixed(1);
}

export const catfishingGame: GameDefinition = {
  slug: "catfishing",
  name: "Catfishing",
  url: "https://catfishing.net",
  accentColor: "#f97316",
  icon: "🐈",
  description: "Guess 10 Wikipedia articles from their categories.",
  direction: "higher_better",
  maxScore: 10,
  epochDate: CATFISHING_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const points =
      typeof parsed.metadata.points === "number"
        ? parsed.metadata.points
        : parsed.score;
    const cleanedGrid = parsed.grid.map(sanitizeCatfishingRow);
    const rows = encodeTokenRows(cleanedGrid, CATFISHING_TO_ASCII);
    return `${formatCatfishingPoints(points)}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(CATFISHING_NOTATION_RE);
    if (!match) return null;

    const points = Number.parseFloat(match[1]!);
    if (!Number.isFinite(points) || points < 0 || points > 10) return null;

    const grid = decodeTokenRows(match[2]!, ASCII_TO_CATFISHING);
    if (!grid) return null;

    return {
      summaryLabel: `${formatCatfishingPoints(points)}/10`,
      grid,
      metadata: { points },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!CATFISHING_HINT_RE.test(text)) return null;

    const scoreMatch = text.match(CATFISHING_SCORE_RE);
    if (!scoreMatch) return null;

    const puzzleNumber = parseFormattedInt(scoreMatch[1]!);
    const score = Number.parseFloat(scoreMatch[2]!);
    if (!Number.isFinite(score) || score < 0 || score > 10) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const tokens: string[] = [];
    for (const line of lines) {
      const cleaned = sanitizeCatfishingRow(line);
      if (!CATFISHING_ROW_RE.test(cleaned)) continue;
      tokens.push(...Array.from(cleaned));
    }
    if (tokens.length !== 10) return null;

    const grid = [tokens.slice(0, 5).join(""), tokens.slice(5, 10).join("")];

    const base: NotationEncodeInput = {
      gameSlug: "catfishing",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(CATFISHING_EPOCH, puzzleNumber),
      score,
      maxScore: 10,
      won: true,
      summaryLabel: `${formatCatfishingPoints(score)}/10`,
      grid,
      metadata: { points: score },
    };
    const notation = this.encodeNotation(base);
    if (!CATFISHING_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
