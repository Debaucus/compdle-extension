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

// Epoch from source: new Date("4/25/2022 17:00:00")
const COLORFLE_EPOCH = "2022-04-25";

const COLORFLE_HEADER_RE =
  /^Colorfle\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s*\((Hard\s+mode)\))?\s+([1-6X])\/6\b/im;
const COLORFLE_ROW_RE = /^(?:🟩|🟨|⬜|⬛){2,6}$/u;
const COLORFLE_NOTATION_RE =
  /^cf([1-6X])([nh])(?::([GYWB]{2,6}(?:\/[GYWB]{2,6})*))?$/;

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

export const colorfleGame: GameDefinition = {
  slug: "colorfle",
  name: "Colorfle",
  url: "https://colorfle.com/",
  accentColor: "#ec4899",
  icon: "🎨",
  description:
    "Mix colors to match the daily target swatch in 6 guesses using Wordle-style tile clues.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: COLORFLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const head = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(head)) return "";
    const mode = parsed.metadata?.hardMode === true ? "h" : "n";
    const rows = parsed.grid
      .map((row) =>
        Array.from(row)
          .map((ch) => EMOJI_TO_CODE[ch] ?? "")
          .join(""),
      )
      .filter((r) => r.length >= 2 && r.length <= 6);
    return rows.length > 0
      ? `cf${head}${mode}:${rows.join("/")}`
      : `cf${head}${mode}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(COLORFLE_NOTATION_RE);
    if (!match) return null;
    const head = match[1]!;
    const hardMode = match[2] === "h";
    const won = head !== "X";
    const guesses = won ? Number.parseInt(head, 10) : 6;
    const grid = match[3]
      ? match[3]
          .split("/")
          .map((r) => [...r].map((c) => CODE_TO_EMOJI[c] ?? "⬜").join(""))
      : [];
    return {
      summaryLabel: won ? `${guesses}/6` : "X/6",
      grid,
      metadata: { won, guesses, hardMode },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(COLORFLE_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const hardMode = Boolean(headerMatch[2]);
    const token = headerMatch[3]!.toUpperCase();
    const won = token !== "X";
    const score = won ? Number.parseInt(token, 10) : 7;

    const grid = text
      .split("\n")
      .map((l) => l.trim())
      .map(stripEmojiVariationSelectors)
      .filter((l) => COLORFLE_ROW_RE.test(l));

    const puzzleDate = getPuzzleDateFromEpoch(COLORFLE_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "colorfle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${score}/6` : "X/6",
      grid,
      metadata: { won, guesses: won ? score : 6, hardMode },
    };
    const notation = this.encodeNotation(base);
    if (!COLORFLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
