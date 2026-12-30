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

// lyricle.app chunk 958: epoch = "April 24, 2022" (0-indexed: #0 = 2022-04-24, #1 = 2022-04-25)
const EPOCH = "2022-04-24";

const HEADER_RE = /^#Lyricle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const ROW_RE = /^((?:(?:🟩|🟧|🟨|🟥|🟦|⬛|⬜)\uFE0F?){6})\s*$/mu;
const NOTATION_RE = /^lyr([1-6X])\/6:([GYRW]{6})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟧": "G",
  "🟨": "Y",
  "🟥": "R",
  "🟦": "R",
  "⬛": "W",
  "⬜": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
  W: "⬜",
};

function toAscii(raw: string): string {
  return [...raw.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

export const lyricleGame: GameDefinition = {
  slug: "lyricle",
  name: "Lyricle",
  url: "https://www.lyricle.app/",
  accentColor: "#2563eb",
  icon: "📝",
  description:
    "Guess the daily song from progressively revealed lyrics in six tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = toAscii((parsed.grid[0] ?? "").trim());
    if (ascii.length !== 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    return `lyr${tag}/6:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const guesses = won ? Number.parseInt(m[1]!, 10) : 7;
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${m[1]}/6`,
      grid: [emoji],
      metadata: { won, guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = text.match(ROW_RE);
    if (!hm || !rm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 0) return null;

    const ascii = toAscii(rm[1]!);
    if (ascii.length !== 6) return null;

    const greenIdx = ascii.indexOf("G");
    const won = greenIdx >= 0;
    const score = won ? greenIdx + 1 : 7;
    const summaryLabel = won ? `${score}/6` : "X/6";
    const canonicalEmoji = [...ascii]
      .map((ch) => ASCII_TO_EMOJI[ch] ?? "")
      .join("");

    const base: NotationEncodeInput = {
      gameSlug: "lyricle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel,
      grid: [canonicalEmoji],
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
