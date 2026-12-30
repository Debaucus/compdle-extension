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

// vgbandle.app bundle: qa(e) = floor(e/864e5) - 19882 -> epoch #0 = 2024-06-08 (#1 = 2024-06-09)
const EPOCH = "2024-06-08";

const HEADER_RE = /^VGBandle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6\s*$/im;
const ROW_RE = /^((?:(?:🟩|🟨|🟥|⬛|❓)\uFE0F?){6})\s*$/mu;
const NOTATION_RE = /^vgb([1-6X])\/6:([GYRB]{6})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
  "⬛": "B",
  "❓": "B",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
  B: "⬛",
};

function toAscii(raw: string): string {
  return [...raw.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

export const vgbandleGame: GameDefinition = {
  slug: "vgbandle",
  name: "Video Game Bandle",
  url: "https://www.vgbandle.app/",
  accentColor: "#6366f1",
  icon: "🕹️",
  description:
    "Guess the daily video game song as MIDI instrument tracks are added layer by layer.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = toAscii((parsed.grid[0] ?? "").trim());
    if (ascii.length !== 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    return `vgb${tag}/6:${ascii}`;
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
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const won = hm[2] !== "X";
    const score = won ? Number.parseInt(hm[2]!, 10) : 7;
    const ascii = toAscii(rm[1]!);
    if (ascii.length !== 6) return null;

    const canonicalEmoji = [...ascii]
      .map((ch) => ASCII_TO_EMOJI[ch] ?? "")
      .join("");

    const base: NotationEncodeInput = {
      gameSlug: "vgbandle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: `${hm[2]}/6`,
      grid: [canonicalEmoji],
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
