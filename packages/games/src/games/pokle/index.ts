import {
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseFormattedInt,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// #0 epoch from source: new Date(2022, 6, 0) (June 30, 2022) / launch July 1–5, 2022
const POKLE_EPOCH = "2022-06-30";

const POKLE_HEADER_RE = /^#Pokle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/im;
const POKLE_ROW_RE = /^(?:🟩|🟨|⬜|⬛){3}$/u;
const POKLE_NOTATION_RE = /^pk([1-6X])(?::([GYWB]{3}(?:\/[GYWB]{3})*))?$/;

const EMOJI_TO_CODE: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "⬜": "W",
  "⬛": "B",
};

const CODE_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  W: "⬜",
  B: "⬛",
};

export const pokleGame: GameDefinition = {
  slug: "pokle",
  name: "Pokle",
  url: "https://poklegame.com/",
  accentColor: "#b91c1c",
  icon: "🃏",
  description:
    "Deduce the five community Texas Hold'em cards (flop, turn, and river) in 6 guesses.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: POKLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const head = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(head)) return "";
    const rows = parsed.grid
      .map((row) =>
        Array.from(row)
          .map((ch) => EMOJI_TO_CODE[ch] ?? "")
          .join(""),
      )
      .filter((r) => r.length === 3);
    return rows.length > 0 ? `pk${head}:${rows.join("/")}` : `pk${head}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(POKLE_NOTATION_RE);
    if (!match) return null;
    const head = match[1]!;
    const won = head !== "X";
    const guesses = won ? Number.parseInt(head, 10) : 6;
    const grid = match[2]
      ? match[2]
          .split("/")
          .map((r) => [...r].map((c) => CODE_TO_EMOJI[c] ?? "⬜").join(""))
      : [];
    return {
      summaryLabel: won ? `${guesses}/6` : "X/6",
      grid,
      metadata: { won, guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(POKLE_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const grid = text
      .split("\n")
      .map((l) => l.trim())
      .map(stripEmojiVariationSelectors)
      .filter((l) => POKLE_ROW_RE.test(l));
    if (grid.length === 0) return null;

    const lastRow = grid[grid.length - 1]!;
    const won = Array.from(lastRow).every((c) => c === "🟩");
    const score = won ? grid.length : 7;

    const puzzleDate = getPuzzleDateFromEpoch(POKLE_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "pokle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${grid.length}/6` : "X/6",
      grid,
      metadata: { won, guesses: grid.length },
    };
    const notation = this.encodeNotation(base);
    if (!POKLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
