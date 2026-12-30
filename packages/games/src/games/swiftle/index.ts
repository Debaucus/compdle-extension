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

// techyonic.co bundle: AD starts "16-03-2022" at index 0 (#1 = 2022-03-16), epoch #0 = 2022-03-15
const EPOCH = "2022-03-15";

const HEADER_RE = /^Swiftle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s*🎉)?\s*$/imu;
const HARD_RE = /^🎯\s*Hard\s+Mode\s*$/imu;
const ROW_RE =
  /^\s*(?:[🔊🔇]\s*)?((?:(?:🟩|🟨|🟥|⬛|⬜)\uFE0F?){6})\s*$/mu;
const NOTATION_RE = /^swl([1-6X])\/6:([GYRBW]{6})(h?)$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
  "⬛": "B",
  "⬜": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
  B: "⬛",
  W: "⬜",
};

function toAscii(raw: string): string {
  return [...raw.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

export const swiftleGame: GameDefinition = {
  slug: "swiftle",
  name: "Swiftle",
  url: "https://www.techyonic.co/swiftle",
  accentColor: "#a855f7",
  icon: "💜",
  description:
    "Guess the daily Taylor Swift song from short audio clips in six tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const cleaned = (parsed.grid[0] ?? "").replace(/^[🔊🔇]\s*/u, "").trim();
    const ascii = toAscii(cleaned);
    if (ascii.length !== 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    const hard = parsed.metadata?.hardMode === true ? "h" : "";
    return `swl${tag}/6:${ascii}${hard}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const guesses = won ? Number.parseInt(m[1]!, 10) : 7;
    const hardMode = m[3] === "h";
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${m[1]}/6`,
      grid: [`${won ? "🔊" : "🔇"}${emoji}`],
      metadata: {
        won,
        guesses,
        ...(hardMode ? { hardMode: true } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = text.match(ROW_RE);
    if (!hm || !rm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const hardMode = HARD_RE.test(text);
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
      gameSlug: "swiftle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel,
      grid: [`${won ? "🔊" : "🔇"}${canonicalEmoji}`],
      metadata: {
        won,
        guesses: score,
        ...(hardMode ? { hardMode: true } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
