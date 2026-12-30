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

const WAFFLE_HEADER_RE = /^#?waffle\s*#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([0-5X])\/5/i;
const WAFFLE_ROW_RE = /^[🟩🟨⬜⬛⭐🌟]{5}$/u;
const WAFFLE_NOTATION_RE = /^([0-5X]):([GYWBSR]{5}(?:\/[GYWBSR]{5})*)$/;
// Waffle #1 corresponds to 2022-01-22 (verified against #1000-#1803), so puzzle #0 epoch is 2022-01-21
const WAFFLE_EPOCH = "2022-01-21";

const WAFFLE_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "⬜": "W",
  "⬛": "B",
  "⭐": "S",
  "🌟": "R",
};

const ASCII_TO_WAFFLE: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  W: "⬜",
  B: "⬛",
  S: "⭐",
  R: "🌟",
};

function sanitizeWaffleRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

function summarizeWaffle(won: boolean, stars: number): string {
  return won ? `${stars}/5 ⭐` : "X/5";
}

export const waffleGame: GameDefinition = {
  slug: "waffle",
  name: "Waffle",
  url: "https://wafflegame.net/daily",
  accentColor: "#f59e0b",
  icon: "🧇",
  description:
    "Rearrange letters into 6 intersecting words on a waffle grid in 15 swaps.",
  direction: "higher_better",
  maxScore: 5,
  epochDate: WAFFLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const outcome = parsed.won ? String(parsed.score) : "X";
    const cleanedGrid = parsed.grid.map(sanitizeWaffleRow);
    const rows = encodeTokenRows(cleanedGrid, WAFFLE_TO_ASCII);
    return `${outcome}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(WAFFLE_NOTATION_RE);
    if (!match) return null;
    const rawOutcome = match[1]!;
    const won = rawOutcome !== "X";
    const stars = won ? Number.parseInt(rawOutcome, 10) : 0;
    const grid = decodeTokenRows(match[2]!, ASCII_TO_WAFFLE);
    if (!grid) return null;
    return {
      summaryLabel: summarizeWaffle(won, stars),
      grid,
      metadata: { stars },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let headerMatch: RegExpMatchArray | null = null;
    let headerIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i]?.match(WAFFLE_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const rawStars = headerMatch[2]!.toUpperCase();
    const won = rawStars !== "X";
    const score = won ? Number.parseInt(rawStars, 10) : 0;

    const grid = lines
      .slice(headerIdx + 1)
      .map(sanitizeWaffleRow)
      .filter((line) => WAFFLE_ROW_RE.test(line));
    if (grid.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "waffle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(WAFFLE_EPOCH, puzzleNumber),
      score,
      maxScore: 5,
      won,
      summaryLabel: summarizeWaffle(won, score),
      grid,
      metadata: { stars: score },
    };
    const notation = this.encodeNotation(base);
    if (!WAFFLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
