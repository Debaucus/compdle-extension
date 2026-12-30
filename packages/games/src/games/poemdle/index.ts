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

// Verified against live poemdle.org bundle: Ef = Date.UTC(2026, 0, 1), header = e + 1 -> epoch (#0) is 2025-12-31
const POEMDLE_EPOCH = "2025-12-31";

const HEADER_RE = /^Poemdle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-5X])\/5\s*$/im;
const ROW_RE = /^[🟩🟨🟥⬜⬛]{1,5}$/u;
const NOTATION_RE = /^pmd([1-5X]):([GYRW]{1,5})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
  "⬜": "W",
  "⬛": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
  W: "⬜",
};

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => ASCII_TO_EMOJI[ch] ?? "⬜").join("");
}

export const poemdleGame: GameDefinition = {
  slug: "poemdle",
  name: "Poemdle",
  url: "https://poemdle.org/",
  accentColor: "#78350f",
  icon: "📜",
  description:
    "Guess the daily poem in up to 5 progressive line reveals - one line, two, four, eight, or the whole poem.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: POEMDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = rowToAscii(parsed.grid?.[0] ?? "");
    if (!ascii || ascii.length > 5) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    return `pmd${tag}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    return {
      summaryLabel: won ? `${m[1]}/5` : "X/5",
      grid: [asciiToRow(m[2]!)],
      metadata: { won },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const puzzleDate = getPuzzleDateFromEpoch(POEMDLE_EPOCH, puzzleNumber);
    const won = hm[2]!.toUpperCase() !== "X";

    const rowLine = text
      .split("\n")
      .map((l) => l.trim().replace(/\uFE0F/g, ""))
      .find((l) => ROW_RE.test(l));
    if (!rowLine) return null;

    const ascii = rowToAscii(rowLine);
    if (!ascii || ascii.length > 5) return null;

    const score = won ? Number.parseInt(hm[2]!, 10) : 6;
    const base: NotationEncodeInput = {
      gameSlug: "poemdle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 5,
      won,
      summaryLabel: won ? `${score}/5` : "X/5",
      grid: [asciiToRow(ascii)],
      metadata: { won },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
