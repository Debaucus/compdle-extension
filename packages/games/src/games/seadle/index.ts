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

// index-DvvZbA0-.js: mo = () => new Date(2025, 11, 22) => puzzle #0 epoch is 2025-12-22
const SEADLE_EPOCH = "2025-12-22";

const HEADER_RE = /^Seadle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*-\s*(\d{1,2})\s+guess(?:es)?\b/im;
const ROW_RE = /^((?:🟩|🟥|🟧|🟨|⬜)+)\s*$/mu;
const NOTATION_RE = /^sd(\d{1,2}):([GROYW]+)$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G", "🟥": "R", "🟧": "O", "🟨": "Y", "⬜": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩", R: "🟥", O: "🟧", Y: "🟨", W: "⬜",
};

export const seadleGame: GameDefinition = {
  slug: "seadle",
  name: "Seadle",
  url: "https://seadle.muhashi.com/",
  accentColor: "#0284c7",
  icon: "🌊",
  description:
    "Guess the daily mystery sea, ocean, gulf, or bay using distance and neighbor clues: created by muhashi.",
  direction: "lower_better",
  maxScore: 10,
  epochDate: SEADLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = [...(parsed.grid[0] ?? "")].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (!ascii) return "";
    const guesses = Math.max(1, Math.round(parsed.score));
    return `sd${guesses}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const guesses = Number.parseInt(m[1]!, 10);
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${guesses} ${guesses === 1 ? "guess" : "guesses"}`,
      grid: [emoji],
      metadata: { guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = stripEmojiVariationSelectors(text).match(ROW_RE);
    if (!hm || !rm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const guesses = Number.parseInt(hm[2]!, 10);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 0 || !Number.isFinite(guesses) || guesses < 1) {
      return null;
    }

    const base: NotationEncodeInput = {
      gameSlug: "seadle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(SEADLE_EPOCH, puzzleNumber),
      score: guesses,
      maxScore: 10,
      won: true,
      summaryLabel: `${guesses} ${guesses === 1 ? "guess" : "guesses"}`,
      grid: [rm[1]!],
      metadata: { guesses },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
