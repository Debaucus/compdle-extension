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

const NERDLE_HEADER_RE = /^(?:nerdlegame|Nerdle)\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6/i;
const NERDLE_ROW_RE = /^[🟩🟪⬛⬜🟦🟧]{8}$/u;
const NERDLE_NOTATION_RE = /^([1-6X]):([GPBWUO]{8}(?:\/[GPBWUO]{8})*)$/;
// Nerdle #1 launched on 2022-01-20, so puzzle #0 epoch is 2022-01-19
const NERDLE_EPOCH = "2022-01-19";

const NERDLE_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟪": "P",
  "⬛": "B",
  "⬜": "W",
  "🟦": "U",
  "🟧": "O",
};

const ASCII_TO_NERDLE: Record<string, string> = {
  G: "🟩",
  P: "🟪",
  B: "⬛",
  W: "⬜",
  U: "🟦",
  O: "🟧",
};

function sanitizeNerdleRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

export const nerdleGame: GameDefinition = {
  slug: "nerdle",
  name: "Nerdle",
  url: "https://nerdlegame.com",
  accentColor: "#9333ea",
  icon: "🧮",
  description: "Guess the hidden 8-character math equation in 6 tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: NERDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const outcome = parsed.won ? String(parsed.score) : "X";
    const cleanedGrid = parsed.grid.map(sanitizeNerdleRow);
    const rows = encodeTokenRows(cleanedGrid, NERDLE_TO_ASCII);
    return `${outcome}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(NERDLE_NOTATION_RE);
    if (!match) return null;

    const rawAttempts = match[1]!;
    const attempts =
      rawAttempts !== "X" ? Number.parseInt(rawAttempts, 10) : 6;
    const grid = decodeTokenRows(match[2]!, ASCII_TO_NERDLE);
    if (!grid) return null;

    return {
      summaryLabel: `${rawAttempts}/6`,
      grid,
      metadata: { attempts },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let headerMatch: RegExpMatchArray | null = null;
    let headerIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i]?.match(NERDLE_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const rawAttempts = headerMatch[2]!.toUpperCase();
    const won = rawAttempts !== "X";
    const score = won ? Number.parseInt(rawAttempts, 10) : 7;
    const attempts = won ? score : 6;

    const grid = lines
      .slice(headerIdx + 1)
      .map(sanitizeNerdleRow)
      .filter((line) => NERDLE_ROW_RE.test(line));
    if (grid.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "nerdle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(NERDLE_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: `${rawAttempts}/6`,
      grid,
      metadata: { attempts },
    };
    const notation = this.encodeNotation(base);
    if (!NERDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
