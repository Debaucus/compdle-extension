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

// Verified against live pkyu.github.io/coastle/app.js: today - 19436 (19436 days since 1970-01-01 = 2023-03-20)
const COASTLE_EPOCH = "2023-03-20";

const HEADER_RE = /^Coastle\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6\s*$/im;
const ROW_RE = /^(?:⬇️|⬆️|⬇|⬆|🟥|🟩){7}$/u;
const NOTATION_RE = /^cst([1-6X]):([DURG]{7}(?:\/[DURG]{7}){0,5})$/;

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => (ch === "⬇" ? "D" : ch === "⬆" ? "U" : ch === "🟥" ? "R" : "G"))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code]
    .map((ch) => (ch === "D" ? "⬇️" : ch === "U" ? "⬆️" : ch === "R" ? "🟥" : "🟩"))
    .join("");
}

export const coastleGame: GameDefinition = {
  slug: "coastle",
  name: "Coastle",
  url: "https://pkyu.github.io/coastle/",
  accentColor: "#ef4444",
  icon: "🎢",
  description:
    "Guess the daily roller coaster in 6 tries using height, speed, length, inversion, and location clues.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: COASTLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const asciiRows = (parsed.grid ?? []).map(rowToAscii);
    if (asciiRows.length < 1 || asciiRows.length > 6 || asciiRows.some((r) => r.length !== 7)) {
      return "";
    }
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    return `cst${tag}:${asciiRows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const asciiRows = m[2]!.split("/");
    return {
      summaryLabel: won ? `${m[1]}/6` : "X/6",
      grid: asciiRows.map(asciiToRow),
      metadata: { won },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const puzzleDate = getPuzzleDateFromEpoch(COASTLE_EPOCH, puzzleNumber);
    const won = hm[2]!.toUpperCase() !== "X";

    const asciiRows = text
      .split("\n")
      .map((l) => l.trim().replace(/\uFE0F/g, ""))
      .filter((l) => ROW_RE.test(l))
      .map(rowToAscii);
    if (asciiRows.length < 1 || asciiRows.length > 6) return null;

    const score = won ? Number.parseInt(hm[2]!, 10) : 7;
    const base: NotationEncodeInput = {
      gameSlug: "coastle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${score}/6` : "X/6",
      grid: asciiRows.map(asciiToRow),
      metadata: { won },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
