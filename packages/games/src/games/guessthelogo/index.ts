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

// Verified in live guessthelogo.wtf bundle: puzzle_start_date = new Date("9/17/2024") (#1)
const GTL_EPOCH = "2024-09-16";

const HEADER_RE = /^#GuessTheLogo\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/im;
const ROW_RE = /^(?:®\uFE0F?\s*)?((?:🟥|🟨|🟩|⬜|⬛){5})\s*$/mu;
const NOTATION_RE = /^gtl([1-5X])\/5:([RGYW]{5})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟥": "R",
  "⬛": "R",
  "🟨": "Y",
  "🟩": "G",
  "⬜": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  R: "🟥",
  Y: "🟨",
  G: "🟩",
  W: "⬜",
};

export const guessthelogoGame: GameDefinition = {
  slug: "guessthelogo",
  name: "Guess The Logo",
  url: "https://guessthelogo.wtf/",
  accentColor: "#0f766e",
  icon: "®️",
  description:
    "Identify the daily brand logo from up to five progressive reveals in five guesses or fewer.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: GTL_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const cleaned = (parsed.grid[0] ?? "").replace(/^®\uFE0F?\s*/u, "").trim();
    const ascii = [...cleaned].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== 5) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-5X]$/.test(tag)) return "";
    return `gtl${tag}/5:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${m[1]}/5`,
      grid: [`® ${emoji}`],
      metadata: { won, guesses: won ? Number.parseInt(m[1]!, 10) : 6 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = text.match(ROW_RE);
    if (!hm || !rm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    const ascii = [...rm[1]!].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== 5) return null;
    const greenIdx = ascii.indexOf("G");
    const won = greenIdx >= 0;
    const score = won ? greenIdx + 1 : 6;
    const summaryLabel = won ? `${score}/5` : "X/5";
    const canonicalEmoji = [...ascii]
      .map((ch) => ASCII_TO_EMOJI[ch] ?? "")
      .join("");

    const base: NotationEncodeInput = {
      gameSlug: "guessthelogo",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(GTL_EPOCH, puzzleNumber),
      score,
      maxScore: 5,
      won,
      summaryLabel,
      grid: [`® ${canonicalEmoji}`],
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
