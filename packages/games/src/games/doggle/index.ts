import {
  FORMATTED_INT_SOURCE,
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

// doggle.app dailyDogs: #1479 = 2026-12-23, #1485 = 2026-12-29, #1486 = 2026-12-30
// => #1 = 2022-12-06, epoch (#0) = 2022-12-05
export const DOGGLE_EPOCH = "2022-12-05";

const HEADER_RE = new RegExp(`^DOGGLE\\s+#(${FORMATTED_INT_SOURCE})\\s*$`, "imu");
const MIXED_SCORE_RE = /^[0-2]\/2$/m;
const ROW_RE = /^[🐶🔻▫]$/u;
const NOTATION_RE = /^dgg([1-5]|X):([GRE]{5})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🐶": "G",
  "🔻": "R",
  "▫": "E",
};

const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🐶",
  R: "🔻",
  E: "▫️",
};

function rowToAscii(line: string): string | null {
  const clean = stripEmojiVariationSelectors(line).trim();
  if (!ROW_RE.test(clean)) return null;
  return EMOJI_TO_ASCII[clean] ?? null;
}

function decodeRows(ascii: string): string[] {
  return [...ascii].map((ch) => ASCII_TO_EMOJI[ch] ?? "");
}

export const doggleGame: GameDefinition = {
  slug: "doggle",
  name: "DOGGLE",
  url: "https://doggle.app/",
  accentColor: "#2C41FF",
  icon: "🐶",
  description: "Guess the daily dog's breed from a photo in 5 attempts.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: DOGGLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = parsed.grid
      .map(rowToAscii)
      .filter((ch): ch is string => ch !== null)
      .join("");
    if (ascii.length !== 5) return "";
    const tag = parsed.won ? String(Math.max(1, Math.min(5, Math.round(parsed.score)))) : "X";
    return `dgg${tag}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(NOTATION_RE);
    if (!match) return null;
    const won = match[1] !== "X";
    const ascii = match[2]!;
    const guesses = won ? Number.parseInt(match[1]!, 10) : 6;
    return {
      summaryLabel: won ? `${guesses}/5` : "X/5",
      grid: decodeRows(ascii),
      metadata: { won, guesses: won ? guesses : 5 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim());
    const headerIdx = lines.findIndex((l) => HEADER_RE.test(l));
    if (headerIdx < 0) return null;

    const headerMatch = lines[headerIdx]!.match(HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    // Gather non-empty lines immediately after the header
    const afterHeader = lines.slice(headerIdx + 1).filter(Boolean);
    if (afterHeader.length < 5) return null;
    // Mixed Breed shares place a "<0-2>/2" line immediately after the header
    if (MIXED_SCORE_RE.test(afterHeader[0]!)) return null;

    const rowTokens: string[] = [];
    for (const line of afterHeader) {
      const token = rowToAscii(line);
      if (token) {
        rowTokens.push(token);
        if (rowTokens.length === 5) break;
      } else if (rowTokens.length > 0) {
        break;
      } else {
        return null;
      }
    }
    if (rowTokens.length !== 5) return null;

    const ascii = rowTokens.join("");
    const winIdx = rowTokens.indexOf("G");
    const won = winIdx >= 0;
    // Guard against malformed rows with multiple correct markers
    if (rowTokens.filter((ch) => ch === "G").length > 1) return null;

    const guesses = won ? winIdx + 1 : 6;
    const canonicalGrid = decodeRows(ascii);
    const base: NotationEncodeInput = {
      gameSlug: "doggle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(DOGGLE_EPOCH, puzzleNumber),
      score: guesses,
      maxScore: 5,
      won,
      summaryLabel: won ? `${guesses}/5` : "X/5",
      grid: canonicalGrid,
      metadata: { won, guesses: won ? guesses : 5 },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
