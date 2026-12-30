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

// Verified against live facedle.app bundle: Na.x = "2022-05-10" (fromGame: 1) -> epoch (#0) is 2022-05-09
const FACEDLE_EPOCH = "2022-05-09";

const HEADER_RE = /^Facedle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const ROW_RE = /^(?:🤩|😖)\s*([🟥🟦🟩🟧⬛⬜]{6})\s*$/u;
const NOTATION_RE = /^fcd([1-6X]):([RGBW]{6})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟥": "R",
  "🟦": "R",
  "🟩": "G",
  "🟧": "G",
  "⬛": "B",
  "⬜": "W",
};

const ASCII_TO_EMOJI: Record<string, string> = {
  R: "🟥",
  G: "🟩",
  B: "⬛",
  W: "⬜️",
};

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => ASCII_TO_EMOJI[ch] ?? "⬜️").join("");
}

export const facedleGame: GameDefinition = {
  slug: "facedle",
  name: "Facedle",
  url: "https://www.facedle.app/",
  accentColor: "#6366f1",
  icon: "🤩",
  description:
    "Guess the mystery famous person from progressive photo reveals in up to 6 tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: FACEDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = rowToAscii(parsed.grid?.[0] ?? "");
    if (ascii.length !== 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    return `fcd${tag}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    return {
      summaryLabel: won ? `${m[1]}/6` : "X/6",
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
    const puzzleDate = getPuzzleDateFromEpoch(FACEDLE_EPOCH, puzzleNumber);

    const lines = text.split("\n").map((l) => l.trim().replace(/\uFE0F/g, ""));
    let rowMatch: RegExpMatchArray | null = null;
    for (const line of lines) {
      const m = line.match(ROW_RE);
      if (m) {
        rowMatch = m;
        break;
      }
    }
    if (!rowMatch) return null;

    const ascii = rowToAscii(rowMatch[1]!);
    if (ascii.length !== 6) return null;
    const winIdx = ascii.indexOf("G");
    const won = winIdx !== -1;
    const score = won ? winIdx + 1 : 7;

    const base: NotationEncodeInput = {
      gameSlug: "facedle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${score}/6` : "X/6",
      grid: [asciiToRow(ascii)],
      metadata: { won },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
