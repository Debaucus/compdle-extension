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

// doctordle.org/static/js/doctordle.js: startDate = 2025-07-16T00:00:00-05:00 (#0), #1 = 2025-07-17
const EPOCH = "2025-07-16";

const HEADER_RE = /^Doctordle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const ROW_RE = /^(?:🏥\s*)?((?:(?:🟥|🟩|⬛)\uFE0F?\s*){6})$/mu;
const NOTATION_RE = /^dct([1-6X])\/6:([RGB]{6})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟥": "R",
  "🟩": "G",
  "⬛": "B",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  R: "🟥",
  G: "🟩",
  B: "⬛",
};

function toAscii(raw: string): string {
  return [...raw.replace(/[\uFE0F\s]/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

export const doctordleGame: GameDefinition = {
  slug: "doctordle",
  name: "Doctordle",
  url: "https://doctordle.org/",
  accentColor: "#0ea5e9",
  icon: "🏥",
  description:
    "Diagnose the daily medical case from progressively revealed clinical clues in six tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: EPOCH,
  resetUtcHour: 5,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const cleaned = (parsed.grid[0] ?? "").replace(/^🏥\s*/u, "").trim();
    const ascii = toAscii(cleaned);
    if (ascii.length !== 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    return `dct${tag}/6:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const guesses = won ? Number.parseInt(m[1]!, 10) : 7;
    const spaced = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(" ");
    return {
      summaryLabel: `${m[1]}/6`,
      grid: [`🏥 ${spaced}`],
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

    const ascii = toAscii(rm[1]!);
    if (ascii.length !== 6) return null;

    const greenIdx = ascii.indexOf("G");
    const won = greenIdx >= 0;
    const score = won ? greenIdx + 1 : 7;
    const spaced = [...ascii].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(" ");

    const base: NotationEncodeInput = {
      gameSlug: "doctordle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${score}/6` : "X/6",
      grid: [`🏥 ${spaced}`],
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
