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

// #1 launched on 2026-10-05, so puzzle #0 epoch is 2026-10-04
const GTC_EPOCH = "2026-10-04";

const HEADER_RE = /^Guess\s+the\s+Chain\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6\b/im;
const CLUES_RE = /^(?:💡\s*)?(No\s+clues\s+used|(\d+)\s+clues?\s+used)\b/imu;
const ROW_RE = /^((?:🟥|🟧|🟨|🟩|✅|⬜){1,6})\s*$/mu;
const NOTATION_RE = /^gtc([1-6X])\/6:c(\d+):([ROYGW]{1,6})$/;

function tokenize(raw: string): string {
  return [...raw.matchAll(/🟥|🟧|🟨|🟩|✅|⬜/gu)]
    .map((m) =>
      m[0] === "🟥" ? "R" :
      m[0] === "🟧" ? "O" :
      m[0] === "🟨" ? "Y" :
      m[0] === "⬜" ? "W" : "G",
    )
    .join("");
}

function toEmoji(ascii: string): string {
  return [...ascii]
    .map((ch) =>
      ch === "R" ? "🟥" :
      ch === "O" ? "🟧" :
      ch === "Y" ? "🟨" :
      ch === "W" ? "⬜" : "✅",
    )
    .join("");
}

export const guessthechainGame: GameDefinition = {
  slug: "guessthechain",
  name: "Guess the Chain",
  url: "https://guessthechain.com/",
  accentColor: "#b45309",
  icon: "📍",
  description:
    "Identify a mystery U.S. chain store or restaurant in 6 guesses from a map of its locations.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: GTC_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = tokenize(parsed.grid[0] ?? "");
    if (!ascii) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    const clues = Math.max(0, Math.round(Number(parsed.metadata?.clues ?? 0)));
    if (!/^[1-6X]$/.test(tag)) return "";
    return `gtc${tag}/6:c${clues}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const clues = Number.parseInt(m[2]!, 10);
    return {
      summaryLabel: `${m[1]}/6`,
      grid: [toEmoji(m[3]!)],
      metadata: { won, clues, guesses: won ? Number.parseInt(m[1]!, 10) : 7 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = stripEmojiVariationSelectors(text).match(ROW_RE);
    if (!hm || !rm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    const won = hm[2] !== "X";
    const score = won ? Number.parseInt(hm[2]!, 10) : 7;
    const cm = text.match(CLUES_RE);
    const clues = cm && cm[2] ? Number.parseInt(cm[2], 10) : 0;
    const ascii = tokenize(rm[1]!);
    if (!ascii) return null;

    const base: NotationEncodeInput = {
      gameSlug: "guessthechain",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(GTC_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: `${hm[2]}/6`,
      grid: [toEmoji(ascii)],
      metadata: { won, clues, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
