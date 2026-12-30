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

// Verified in https://quizl.io/_next/static/chunks/pages/_app-17a67e1c1d593a85.js ("March 15, 2022")
const QUIZL_EPOCH = "2022-03-15";

const HEADER_RE =
  /Quizl\s*#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+((?:🟩|🟥){5})(?:\s*🧠)?(?:\s*\|\s*🔥\s*x(\d+))?/iu;
const NOTATION_RE = /^qzl([0-5]):([GR]{5})$/;

function rowToAscii(row: string): string {
  return [...row.replace(/\uFE0F/g, "")]
    .map((ch) => (ch === "🟩" ? "G" : ch === "🟥" ? "R" : ""))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => (ch === "G" ? "🟩" : "🟥")).join("");
}

export const quizlGame: GameDefinition = {
  slug: "quizl",
  name: "Quizl",
  url: "https://quizl.io/",
  accentColor: "#2563eb",
  icon: "🧠",
  description:
    "Answer five daily multiple-choice trivia questions with no take-backs and aim for a perfect 5/5.",
  direction: "higher_better",
  maxScore: 5,
  epochDate: QUIZL_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.max(0, Math.min(5, Math.round(parsed.score)));
    const row = rowToAscii(parsed.grid?.[0] ?? "");
    if (row.length !== 5) return "";
    return `qzl${score}:${row}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    return {
      summaryLabel: `${score}/5`,
      grid: [asciiToRow(m[2]!)],
      metadata: { won: score > 0 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const row = rowToAscii(hm[2]!);
    if (row.length !== 5) return null;
    const score = [...row].filter((c) => c === "G").length;
    const streak = hm[3] ? Number.parseInt(hm[3], 10) : undefined;

    const base: NotationEncodeInput = {
      gameSlug: "quizl",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(QUIZL_EPOCH, puzzleNumber),
      score,
      maxScore: 5,
      won: score > 0,
      summaryLabel: `${score}/5`,
      grid: [asciiToRow(row)],
      metadata: {
        won: score > 0,
        ...(streak !== undefined ? { streak } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
