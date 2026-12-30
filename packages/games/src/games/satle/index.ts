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

// assets/index-BOiZUzH9.js: Sn = (t) => (Date.UTC(...) - Date.UTC(2025, 7, 1)) / 864e5
const SATLE_EPOCH = "2025-08-01";

const HEADER_RE = /^🛰\s*Satle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6(?=\s|$)/imu;
const ROW_RE = /^((?:🟩|🟥|⬛|⬜){6})\s*$/mu;
const NOTATION_RE = /^st([1-6X]):([GRKW]{6})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟥": "R",
  "⬛": "K",
  "⬜": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  R: "🟥",
  K: "⬛",
  W: "⬜",
};

function stripBidi(text: string): string {
  return text.replace(/[\u2066-\u2069]/g, "");
}

export const satleGame: GameDefinition = {
  slug: "satle",
  name: "Satle",
  url: "https://satle.ca/",
  accentColor: "#0f172a",
  icon: "🛰️",
  description:
    "Guess the daily mystery city from a satellite image in six tries as each miss zooms out: by Reality War Games.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: SATLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = [...(parsed.grid[0] ?? "")].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== 6) return "";
    const tag = parsed.won ? String(Math.max(1, Math.min(6, Math.round(parsed.score)))) : "X";
    return `st${tag}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const ascii = m[2]!;
    const emoji = [...ascii].map((c) => ASCII_TO_EMOJI[c] ?? "").join("");
    const guesses = won ? Number.parseInt(m[1]!, 10) : 7;
    return {
      summaryLabel: won ? `${guesses}/6` : "X/6",
      grid: [emoji],
      metadata: { guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = stripBidi(normalizeShareText(rawText));
    const hm = text.match(HEADER_RE);
    const rm = stripEmojiVariationSelectors(text).match(ROW_RE);
    if (!hm || !rm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 0) return null;

    const row = rm[1]!;
    const ascii = [...row].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== 6) return null;

    const greenIndex = ascii.indexOf("G");
    const won = hm[2] !== "X" && greenIndex >= 0;
    const guesses = won
      ? hm[2] !== "X"
        ? Number.parseInt(hm[2]!, 10)
        : greenIndex + 1
      : 7;
    if (won && (!Number.isFinite(guesses) || guesses < 1 || guesses > 6)) return null;

    const base: NotationEncodeInput = {
      gameSlug: "satle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(SATLE_EPOCH, puzzleNumber),
      score: guesses,
      maxScore: 6,
      won,
      summaryLabel: won ? `${guesses}/6` : "X/6",
      grid: [row],
      metadata: { guesses },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
