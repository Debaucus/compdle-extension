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

// Verified against live squirdle.fireblend.com/data/daily.json:
// #418 = 2023-03-05, #1808 = 2026-12-24, #2418 = 2028-08-25 -> epoch (#0) is 2022-01-11
const SQUIRDLE_EPOCH = "2022-01-11";

const HEADER_RE = /^Squirdle\s+Daily\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*[-–—]\s*(\d+|X)\/(\d+)\s*$/im;
const ROW_RE = /^([✅🔼🔽🟨❌🟦]{5})(?:\s+.*)?$/u;
const NOTATION_RE = /^sqd(\d+|X)m(\d+):([GUDYRB]{5}(?:\/[GUDYRB]{5})*)$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "✅": "G",
  "🔼": "U",
  "🔽": "D",
  "🟨": "Y",
  "❌": "R",
  "🟦": "B",
};

const ASCII_TO_EMOJI: Record<string, string> = {
  G: "✅",
  U: "🔼",
  D: "🔽",
  Y: "🟨",
  R: "❌",
  B: "🟦",
};

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
}

export const squirdleGame: GameDefinition = {
  slug: "squirdle",
  name: "Squirdle Daily",
  url: "https://squirdle.fireblend.com/daily.html",
  accentColor: "#2563eb",
  icon: "🐢",
  description:
    "Guess the daily Pokémon in 8 tries using generation, dual-type, height, and weight clues.",
  direction: "lower_better",
  maxScore: 8,
  epochDate: SQUIRDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const asciiRows = (parsed.grid ?? []).map(rowToAscii);
    if (asciiRows.length === 0 || asciiRows.some((r) => r.length !== 5)) return "";
    const maxAttempts = Math.max(1, Math.round(parsed.maxScore || 8));
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    return `sqd${tag}m${maxAttempts}:${asciiRows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const maxAttempts = Number.parseInt(m[2]!, 10);
    const asciiRows = m[3]!.split("/");
    return {
      summaryLabel: won ? `${m[1]}/${maxAttempts}` : `X/${maxAttempts}`,
      grid: asciiRows.map(asciiToRow),
      metadata: { won, maxAttempts },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const puzzleDate = getPuzzleDateFromEpoch(SQUIRDLE_EPOCH, puzzleNumber);
    const maxAttempts = Number.parseInt(hm[3]!, 10);
    if (!Number.isFinite(maxAttempts) || maxAttempts < 1) return null;

    const won = hm[2]!.toUpperCase() !== "X";
    const asciiRows: string[] = [];
    for (const line of text.split("\n")) {
      const rm = line.trim().replace(/\uFE0F/g, "").match(ROW_RE);
      if (rm) asciiRows.push(rowToAscii(rm[1]!));
    }
    if (asciiRows.length === 0) return null;

    const score = won ? Number.parseInt(hm[2]!, 10) : maxAttempts + 1;
    const base: NotationEncodeInput = {
      gameSlug: "squirdle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: maxAttempts,
      won,
      summaryLabel: won ? `${score}/${maxAttempts}` : `X/${maxAttempts}`,
      grid: asciiRows.map(asciiToRow),
      metadata: { won, maxAttempts },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
