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

// api.flickle.app/api/round/current: number 1716 on 2026-12-23 -> #1 = 2022-04-13, epoch #0 = 2022-04-12
const FLICKLE_EPOCH = "2022-04-12";

const HEADER_RE = /^#(?:Flickle|Spookle)\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const ROW_RE = /^(?:(?:🎬|🎃|🎄)\s*)?((?:🟥|⬛|🟩|🟪|⬜){6})(?:❌)?\s*$/mu;
const NOTATION_RE = /^fl([1-6X])\/6:([RBGW]{6})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟥": "R",
  "⬛": "B",
  "🟩": "G",
  "🟪": "G",
  "⬜": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  R: "🟥",
  B: "⬛",
  G: "🟩",
  W: "⬜",
};

export const flickleGame: GameDefinition = {
  slug: "flickle",
  name: "Flickle",
  url: "https://flickle.app/",
  accentColor: "#e11d48",
  icon: "🎬",
  description:
    "Guess the daily movie from progressively revealed video clips in six tries or fewer.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: FLICKLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const raw = (parsed.grid[0] ?? "")
      .replace(/^(?:🎬|🎃|🎄)\s*/u, "")
      .replace(/❌\s*$/u, "")
      .trim();
    const ascii = [...raw].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    return `fl${tag}/6:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${m[1]}/6`,
      grid: [`🎬${emoji}${won ? "" : "❌"}`],
      metadata: { won, guesses: won ? Number.parseInt(m[1]!, 10) : 7 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = stripEmojiVariationSelectors(text).match(ROW_RE);
    if (!hm || !rm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const ascii = [...rm[1]!].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== 6) return null;
    const greenIdx = ascii.indexOf("G");
    const won = greenIdx >= 0;
    const score = won ? greenIdx + 1 : 7;
    const summaryLabel = won ? `${score}/6` : "X/6";
    const canonicalEmoji = [...ascii]
      .map((ch) => ASCII_TO_EMOJI[ch] ?? "")
      .join("");

    const base: NotationEncodeInput = {
      gameSlug: "flickle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(FLICKLE_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel,
      grid: [`🎬${canonicalEmoji}${won ? "" : "❌"}`],
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
