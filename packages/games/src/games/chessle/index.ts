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

// Launched mid-February 2022 (~2022-02-18)
const CHESSLE_EPOCH = "2022-02-17";

const CHESSLE_HEADER_RE =
  /^Chessle\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s*\((Normal|Expert)\))?\s+([1-6X])\/6\b/im;
const CHESSLE_ROW_RE = /^(?:(?:🟩|🟨|⬛|⬜)\s*){4,12}$/u;
const CHESSLE_NOTATION_RE =
  /^cl([1-6X])([ne])(?::([GYBW]{4,12}(?:\/[GYBW]{4,12})*))?$/;

const EMOJI_TO_CODE: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "⬛": "B",
  "⬜": "W",
};

const CODE_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  B: "⬛",
  W: "⬜",
};

export const chessleGame: GameDefinition = {
  slug: "chessle",
  name: "Chessle",
  url: "https://jackli.gg/chessle/",
  accentColor: "#15803d",
  icon: "♟️",
  description:
    "Guess today's entire chess opening sequence (6 plies Normal, 10 plies Expert) in 6 tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: CHESSLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const head = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(head)) return "";
    const diff = parsed.metadata?.difficulty === "Expert" ? "e" : "n";
    const rows = parsed.grid
      .map((row) =>
        Array.from(row.replace(/\s+/g, ""))
          .map((ch) => EMOJI_TO_CODE[ch] ?? "")
          .join(""),
      )
      .filter((r) => r.length >= 4 && r.length <= 12);
    return rows.length > 0
      ? `cl${head}${diff}:${rows.join("/")}`
      : `cl${head}${diff}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(CHESSLE_NOTATION_RE);
    if (!match) return null;
    const head = match[1]!;
    const difficulty = match[2] === "e" ? "Expert" : "Normal";
    const won = head !== "X";
    const guesses = won ? Number.parseInt(head, 10) : 6;
    const grid = match[3]
      ? match[3]
          .split("/")
          .map((r) => [...r].map((c) => CODE_TO_EMOJI[c] ?? "⬛").join(""))
      : [];
    return {
      summaryLabel: won ? `${guesses}/6 (${difficulty})` : `X/6 (${difficulty})`,
      grid,
      metadata: { won, guesses, difficulty },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(CHESSLE_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const difficulty =
      headerMatch[2]?.toLowerCase() === "expert" ? "Expert" : "Normal";
    const token = headerMatch[3]!.toUpperCase();
    const won = token !== "X";
    const score = won ? Number.parseInt(token, 10) : 7;

    const grid = text
      .split("\n")
      .map((l) => l.trim())
      .map(stripEmojiVariationSelectors)
      .filter((l) => CHESSLE_ROW_RE.test(l))
      .map((l) => l.replace(/\s+/g, ""));

    const puzzleDate = getPuzzleDateFromEpoch(CHESSLE_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "chessle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${score}/6 (${difficulty})` : `X/6 (${difficulty})`,
      grid,
      metadata: { won, guesses: won ? score : 6, difficulty },
    };
    const notation = this.encodeNotation(base);
    if (!CHESSLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
