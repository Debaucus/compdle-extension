import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
import {
  getPuzzleNumberForDate,
  normalizeShareText,
  parseDateFromText,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const GLOBLE_HINT_RE =
  /#globle\b|globle-game\.com|\bGloble\b|^[🌎🌍🌏]\s+.+\s+[🌎🌍🌏]$/im;
const GLOBLE_ROW_RE =
  /^([⬜🟨🟧🟥🟫🟩🟦🟪]+)(?:\s*=\s*(\d+|X))?$/iu;
const GLOBLE_NOTATION_RE = /^(\d+)(X?):([WYORNGBP]+(?:\/[WYORNGBP]+)*)$/;
// Globle launched 2022-02-01, so puzzle #0 epoch is 2022-01-31
const GLOBLE_EPOCH = "2022-01-31";

const GLOBLE_TO_ASCII: Record<string, string> = {
  "⬜": "W",
  "🟨": "Y",
  "🟧": "O",
  "🟥": "R",
  "🟫": "N",
  "🟩": "G",
  "🟦": "B",
  "🟪": "P",
};

const ASCII_TO_GLOBLE: Record<string, string> = {
  W: "⬜",
  Y: "🟨",
  O: "🟧",
  R: "🟥",
  N: "🟫",
  G: "🟩",
  B: "🟦",
  P: "🟪",
};

export const globleGame: GameDefinition = {
  slug: "globle",
  name: "Globle",
  url: "https://globle-game.com/game",
  accentColor: "#14b8a6",
  icon: "🌎",
  description: "Find the mystery country using hotter-and-colder distance clues.",
  direction: "lower_better",
  maxScore: 50,
  epochDate: GLOBLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const guesses =
      typeof parsed.metadata.guesses === "number"
        ? parsed.metadata.guesses
        : parsed.score;
    const gaveUp = !parsed.won && parsed.summaryLabel.startsWith("X");
    const rows = encodeTokenRows(parsed.grid, GLOBLE_TO_ASCII);
    return `${guesses}${gaveUp ? "X" : ""}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(GLOBLE_NOTATION_RE);
    if (!match) return null;
    const guesses = Number.parseInt(match[1]!, 10);
    const gaveUp = match[2] === "X";
    const grid = decodeTokenRows(match[3]!, ASCII_TO_GLOBLE);
    if (!grid) return null;
    return {
      summaryLabel: gaveUp ? `X (${guesses})` : `${guesses}`,
      grid,
      metadata: { guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!GLOBLE_HINT_RE.test(text)) return null;

    const puzzleDate = parseDateFromText(text);
    if (!puzzleDate) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const grid: string[] = [];
    let explicitGuesses: number | null = null;
    let totalSquares = 0;
    let gaveUp = false;

    for (const line of lines) {
      const m = stripEmojiVariationSelectors(line).match(GLOBLE_ROW_RE);
      if (!m) continue;
      const squares = m[1]!;
      grid.push(squares);
      totalSquares += Array.from(squares).length;
      if (m[2]) {
        if (m[2].toUpperCase() === "X") {
          gaveUp = true;
        } else {
          explicitGuesses = Number.parseInt(m[2], 10);
        }
      }
    }

    if (grid.length === 0) return null;

    const guesses = explicitGuesses ?? totalSquares;
    const won = !gaveUp && grid.some((row) => row.includes("🟩"));
    const puzzleNumber = getPuzzleNumberForDate(GLOBLE_EPOCH, puzzleDate);

    const base: NotationEncodeInput = {
      gameSlug: "globle",
      puzzleNumber,
      puzzleDate,
      score: guesses,
      maxScore: 50,
      won,
      summaryLabel: gaveUp ? `X (${guesses})` : `${guesses}`,
      grid,
      metadata: { guesses },
    };
    const notation = this.encodeNotation(base);
    if (!GLOBLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
