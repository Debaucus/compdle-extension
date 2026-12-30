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

// Launched mid-July 2022
const CHESSGUESSR_EPOCH = "2022-07-15";

const CHESSGUESSR_HEADER_RE = /^Chessguessr\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-5X])\/5\b/im;
const CHESSGUESSR_ROW_RE = /^(?:🟩|🟨|🟦|🟧|⬛|⬜){5}$/u;
const CHESSGUESSR_NOTATION_RE =
  /^cg([1-5X])(?::([GYUOBW]{5}(?:\/[GYUOBW]{5})*))?$/;

const EMOJI_TO_CODE: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟦": "U",
  "🟧": "O",
  "⬛": "B",
  "⬜": "W",
};

const CODE_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  U: "🟦",
  O: "🟧",
  B: "⬛",
  W: "⬜",
};

export const chessguessrGame: GameDefinition = {
  slug: "chessguessr",
  name: "Chessguessr",
  url: "https://www.chessguessr.com/",
  accentColor: "#0ea5e9",
  icon: "♞",
  description:
    "Guess the next five moves played in a real master chess game in 5 tries.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: CHESSGUESSR_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const head = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-5X]$/.test(head)) return "";
    const rows = parsed.grid
      .map((row) =>
        Array.from(row)
          .map((ch) => EMOJI_TO_CODE[ch] ?? "")
          .join(""),
      )
      .filter((r) => r.length === 5);
    return rows.length > 0 ? `cg${head}:${rows.join("/")}` : `cg${head}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(CHESSGUESSR_NOTATION_RE);
    if (!match) return null;
    const head = match[1]!;
    const won = head !== "X";
    const guesses = won ? Number.parseInt(head, 10) : 5;
    const grid = match[2]
      ? match[2]
          .split("/")
          .map((r) => [...r].map((c) => CODE_TO_EMOJI[c] ?? "⬛").join(""))
      : [];
    return {
      summaryLabel: won ? `${guesses}/5` : "X/5",
      grid,
      metadata: { won, guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(CHESSGUESSR_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const token = headerMatch[2]!.toUpperCase();
    const won = token !== "X";
    const score = won ? Number.parseInt(token, 10) : 6;

    const grid = text
      .split("\n")
      .map((l) => l.trim())
      .map(stripEmojiVariationSelectors)
      .filter((l) => CHESSGUESSR_ROW_RE.test(l));

    const puzzleDate = getPuzzleDateFromEpoch(CHESSGUESSR_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "chessguessr",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 5,
      won,
      summaryLabel: won ? `${score}/5` : "X/5",
      grid,
      metadata: { won, guesses: won ? score : 5 },
    };
    const notation = this.encodeNotation(base);
    if (!CHESSGUESSR_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
