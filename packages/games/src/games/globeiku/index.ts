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

// main-DpVXQ_Q5.js: Math.floor((Date.now() - new Date("2024-01-01").getTime()) / 864e5)
const GLOBEIKU_EPOCH = "2024-01-01";

const HEADER_RE =
  /^Globeiku\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-7X])\/7\s+((?:🟥|🟩|⬜){7})(?=\s|$)/imu;
const NOTATION_RE = /^gk([1-7X])\/7:([RGW]{7})$/;

const EMOJI_TO_ASCII: Record<string, string> = { "🟥": "R", "🟩": "G", "⬜": "W" };
const ASCII_TO_EMOJI: Record<string, string> = { R: "🟥", G: "🟩", W: "⬜" };

export const globeikuGame: GameDefinition = {
  slug: "globeiku",
  name: "Globeiku",
  url: "https://www.globeiku.com/",
  accentColor: "#2d7a4f",
  icon: "🗾",
  description:
    "Guess the daily country from a poetic three-line haiku clue in up to 7 tries.",
  direction: "lower_better",
  maxScore: 7,
  epochDate: GLOBEIKU_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = [...(parsed.grid[0] ?? "")].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== 7) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-7X]$/.test(tag)) return "";
    return `gk${tag}/7:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${m[1]}/7`,
      grid: [emoji],
      metadata: { won, guesses: won ? Number.parseInt(m[1]!, 10) : 8 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const m = text.match(HEADER_RE);
    if (!m) return null;
    const puzzleNumber = parseFormattedInt(m[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    const won = m[2] !== "X";
    const score = won ? Number.parseInt(m[2]!, 10) : 8;
    const emojiRow = m[3]!;

    const base: NotationEncodeInput = {
      gameSlug: "globeiku",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(GLOBEIKU_EPOCH, puzzleNumber),
      score,
      maxScore: 7,
      won,
      summaryLabel: `${m[2]}/7`,
      grid: [emojiRow],
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
