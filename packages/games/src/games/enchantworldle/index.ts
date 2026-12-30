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

const ENCHANT_EPOCH = "2022-03-20";

const ENCHANT_HEADER_RE =
  /^Enchant\s+Worldle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-9]\d*|X)\s*\/\s*(\d{1,2})\b/im;
const ENCHANT_ROW_RE = /^(?:🟩|🟨|⬛|⬜|🟧|🟦){6}$/u;
const ENCHANT_NOTATION_RE = /^ew(\d{1,2}|X)\/(\d{1,2})(?::([GYBWOU]{6}(?:\/[GYBWOU]{6})*))?$/;

const EMOJI_TO_CODE: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "⬛": "B",
  "⬜": "W",
  "🟧": "O",
  "🟦": "U",
};

const CODE_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  B: "⬛",
  W: "⬜",
  O: "🟧",
  U: "🟦",
};

export const enchantworldleGame: GameDefinition = {
  slug: "enchantworldle",
  name: "Enchant Worldle",
  url: "https://enchantworldle.com/",
  accentColor: "#7c3aed",
  icon: "🧙",
  description:
    "Guess the daily Magic: The Gathering card using mana value, color, rarity, type, subtype, and set clues.",
  direction: "lower_better",
  maxScore: 10,
  epochDate: ENCHANT_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const maxScore = Math.round(parsed.maxScore || 10);
    if (maxScore < 1 || maxScore > 20) return "";
    const head = parsed.won ? String(Math.round(parsed.score)) : "X";
    const rows = parsed.grid
      .map((row) =>
        Array.from(row)
          .map((ch) => EMOJI_TO_CODE[ch] ?? "")
          .join(""),
      )
      .filter((r) => r.length === 6);
    return rows.length > 0
      ? `ew${head}/${maxScore}:${rows.join("/")}`
      : `ew${head}/${maxScore}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(ENCHANT_NOTATION_RE);
    if (!match) return null;
    const head = match[1]!;
    const maxScore = Number.parseInt(match[2]!, 10);
    if (!Number.isFinite(maxScore) || maxScore < 1 || maxScore > 20) return null;
    const won = head !== "X";
    const guesses = won ? Number.parseInt(head, 10) : maxScore;
    if (won && (guesses < 1 || guesses > maxScore)) return null;
    const grid = match[3]
      ? match[3]
          .split("/")
          .map((r) => [...r].map((c) => CODE_TO_EMOJI[c] ?? "⬛").join(""))
      : [];
    return {
      summaryLabel: won ? `${guesses}/${maxScore}` : `X/${maxScore}`,
      grid,
      metadata: { won, guesses, maxScore },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(ENCHANT_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const scoreToken = headerMatch[2]!.toUpperCase();
    const maxScore = Number.parseInt(headerMatch[3]!, 10);
    if (
      !Number.isFinite(puzzleNumber) ||
      puzzleNumber <= 0 ||
      !Number.isFinite(maxScore) ||
      maxScore < 1 ||
      maxScore > 20
    ) {
      return null;
    }

    const won = scoreToken !== "X";
    const score = won ? Number.parseInt(scoreToken, 10) : maxScore + 1;
    if (won && (score < 1 || score > maxScore)) return null;

    const grid = text
      .split("\n")
      .map((l) => l.trim())
      .map(stripEmojiVariationSelectors)
      .filter((l) => ENCHANT_ROW_RE.test(l));

    const puzzleDate = getPuzzleDateFromEpoch(ENCHANT_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "enchantworldle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore,
      won,
      summaryLabel: won ? `${score}/${maxScore}` : `X/${maxScore}`,
      grid,
      metadata: { won, guesses: won ? score : maxScore, maxScore },
    };
    const notation = this.encodeNotation(base);
    if (!ENCHANT_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
