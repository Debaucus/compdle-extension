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

// Verified against live muhashi.com/aita-guesser bundle:
// Sl() = floor((UTC_today - Date.UTC(2025, 9, 18)) / 86400000) -> epoch (#0) is 2025-10-18
const AITAGUESSER_EPOCH = "2025-10-18";

const HEADER_RE = /^AITA\s+Guesser\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([0-3])\/3\s*$/im;
const ROW_RE = /^(?:✅|❌)(?:\s*(?:✅|❌)){2}$/u;
const NOTATION_RE = /^ait([0-3]):([GR]{3})$/;

function rowToAscii(line: string): string {
  return [...line.replace(/[\uFE0F\s]+/g, "")]
    .map((ch) => (ch === "✅" ? "G" : "R"))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => (ch === "G" ? "✅" : "❌")).join(" ");
}

function countCorrect(ascii: string): number {
  let n = 0;
  for (const ch of ascii) if (ch === "G") n += 1;
  return n;
}

export const aitaguesserGame: GameDefinition = {
  slug: "aitaguesser",
  name: "AITA Guesser",
  url: "https://muhashi.com/aita-guesser/",
  accentColor: "#f97316",
  icon: "⚖️",
  description:
    "Guess the official Reddit /r/AmITheAsshole verdict across 3 daily posts.",
  direction: "higher_better",
  maxScore: 3,
  epochDate: AITAGUESSER_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = rowToAscii(parsed.grid?.[0] ?? "");
    if (ascii.length !== 3) return "";
    const correct = countCorrect(ascii);
    return `ait${correct}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const correct = Number.parseInt(m[1]!, 10);
    if (countCorrect(m[2]!) !== correct) return null;
    return {
      summaryLabel: `${correct}/3`,
      grid: [asciiToRow(m[2]!)],
      metadata: { correct },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const puzzleDate = getPuzzleDateFromEpoch(AITAGUESSER_EPOCH, puzzleNumber);
    const headerCorrect = Number.parseInt(hm[2]!, 10);

    const rowLine = text
      .split("\n")
      .map((l) => l.trim().replace(/\uFE0F/g, ""))
      .find((l) => ROW_RE.test(l));
    if (!rowLine) return null;

    const ascii = rowToAscii(rowLine);
    if (ascii.length !== 3 || countCorrect(ascii) !== headerCorrect) return null;

    const base: NotationEncodeInput = {
      gameSlug: "aitaguesser",
      puzzleNumber,
      puzzleDate,
      score: headerCorrect,
      maxScore: 3,
      won: headerCorrect > 0,
      summaryLabel: `${headerCorrect}/3`,
      grid: [asciiToRow(ascii)],
      metadata: { correct: headerCorrect },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
