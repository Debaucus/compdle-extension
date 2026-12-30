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

// #0 epoch from source: new Date("February 2, 2022 00:00:00")
const MAHJONG_EPOCH = "2022-02-02";

const MAHJONG_HEADER_RE = /^Mahjong\s+Handle\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6\b/im;
const MAHJONG_ROW_RE = /^(?:🟩|🟨|⬜|⬛){10,20}$/u;
const MAHJONG_NOTATION_RE =
  /^mh([1-6X])(?::([GYWB]{10,20}(?:\/[GYWB]{10,20})*))?$/;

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

export const mahjonghandleGame: GameDefinition = {
  slug: "mahjonghandle",
  name: "Mahjong Handle",
  url: "https://mahjong-handle.update.sh/",
  accentColor: "#4f46e5",
  icon: "🀄",
  description:
    "Guess today's winning 14-tile Riichi Mahjong hand in 6 tries using Wordle-style tile clues.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: MAHJONG_EPOCH,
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
      .filter((r) => r.length >= 10 && r.length <= 20);
    return rows.length > 0 ? `mh${head}:${rows.join("/")}` : `mh${head}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(MAHJONG_NOTATION_RE);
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
    const headerMatch = text.match(MAHJONG_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 0) return null;

    const token = headerMatch[2]!.toUpperCase();
    const won = token !== "X";
    const score = won ? Number.parseInt(token, 10) : 7;

    const grid = text
      .split("\n")
      .map((l) => l.trim())
      .map(stripEmojiVariationSelectors)
      .filter((l) => MAHJONG_ROW_RE.test(l));

    const puzzleDate = getPuzzleDateFromEpoch(MAHJONG_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "mahjonghandle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${score}/6` : "X/6",
      grid,
      metadata: { won, guesses: won ? score : 6 },
    };
    const notation = this.encodeNotation(base);
    if (!MAHJONG_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
