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

// EPOCH_DATE = Date.UTC(2026, 5, 2) => #1 is 2026-06-02, so #0 epoch is 2026-06-01
const ENERGLE_EPOCH = "2026-06-01";

const HEADER_RE =
  /^Energle\s*⚡?\s*#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6\s+((?:🟩|🟨|🟧|🟥){1,6})(?=\s|$)/imu;
const NOTATION_RE = /^en([1-6X])\/6:([GYOR]{1,6})$/;

const EMOJI_TO_ASCII: Record<string, string> = { "🟩": "G", "🟨": "Y", "🟧": "O", "🟥": "R" };
const ASCII_TO_EMOJI: Record<string, string> = { G: "🟩", Y: "🟨", O: "🟧", R: "🟥" };

export const energleGame: GameDefinition = {
  slug: "energle",
  name: "Energle",
  url: "https://energle.org/",
  accentColor: "#eab308",
  icon: "⚡",
  description:
    "Guess the daily country from its electricity mix and power generation profile in 6 tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: ENERGLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = [...(parsed.grid[0] ?? "")].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (!ascii) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    return `en${tag}/6:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${m[1]}/6`,
      grid: [emoji],
      metadata: { won, score: won ? Number.parseInt(m[1]!, 10) : 7 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const m = text.match(HEADER_RE);
    if (!m) return null;
    const puzzleNumber = parseFormattedInt(m[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    const won = m[2] !== "X";
    const score = won ? Number.parseInt(m[2]!, 10) : 7;
    const emojiRow = m[3]!;

    const base: NotationEncodeInput = {
      gameSlug: "energle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(ENERGLE_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: `${m[2]}/6`,
      grid: [emojiRow],
      metadata: { won, score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
