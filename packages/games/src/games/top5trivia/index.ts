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

// Verified in https://topfivetrivia.com/_next/static/chunks/app/page-7fa39ecaf3305515.js (#1 = 2024-02-25)
const TOP5_EPOCH = "2024-02-24";

const HEADER_RE = /^Top\s+5\s+(.+?)\s*\(#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\)\s*$/im;
const ROW_RE = /^(?:⬜️?|🟥|🟧|🟨|🟩|🟦){5}$/u;
const NOTATION_RE = /^t5t([0-5]):([WROYGB]{5})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "⬜": "W",
  "🟥": "R",
  "🟧": "O",
  "🟨": "Y",
  "🟩": "G",
  "🟦": "B",
};

const ASCII_TO_EMOJI: Record<string, string> = {
  W: "⬜",
  R: "🟥",
  O: "🟧",
  Y: "🟨",
  G: "🟩",
  B: "🟦",
};

function rowToAscii(row: string): string {
  return [...row.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => ASCII_TO_EMOJI[ch] ?? "⬜").join("");
}

export const top5triviaGame: GameDefinition = {
  slug: "top5trivia",
  name: "Top 5",
  url: "https://topfivetrivia.com/",
  accentColor: "#f97316",
  icon: "🖐️",
  description:
    "Name the top five entries in a daily trivia category before running out of five lives.",
  direction: "higher_better",
  maxScore: 5,
  epochDate: TOP5_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.max(0, Math.min(5, Math.round(parsed.score)));
    const row = rowToAscii(parsed.grid?.[0] ?? "");
    if (row.length !== 5) return "";
    return `t5t${score}:${row}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    return {
      summaryLabel: `${score}/5`,
      grid: [asciiToRow(m[2]!)],
      metadata: { won: score === 5 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[2]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    const rawRow = text
      .split("\n")
      .map((l) => l.trim())
      .find((l) => ROW_RE.test(l));
    if (!rawRow) return null;

    const row = rowToAscii(rawRow);
    if (row.length !== 5) return null;
    const score = [...row].filter((c) => c !== "W").length;

    const base: NotationEncodeInput = {
      gameSlug: "top5trivia",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(TOP5_EPOCH, puzzleNumber),
      score,
      maxScore: 5,
      won: score === 5,
      summaryLabel: `${score}/5`,
      grid: [asciiToRow(row)],
      metadata: { won: score === 5 },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
