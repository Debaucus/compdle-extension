import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
import {
  getPuzzleDateFromEpoch,
  getPuzzleNumberForDate,
  normalizeShareText,
  parseDateFromText,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const THRICE_HINT_RE = /\bThrice\b|thrice\.geekswhodrink\.com/i;
const THRICE_NUM_HEADER_RE = /^Thrice\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/i;
const THRICE_SCORE_RE =
  /\bScore:\s*(\d{1,2})\s*\/\s*15\b|\b(\d{1,2})\s*\/\s*15\b|\b(\d{1,2})\s+points?\b/i;
const THRICE_ROUND_RE = /^Round\s+([1-5]):\s*([0-3]|❌|X)(?=\s|$)/iu;
const THRICE_ROW_RE = /^[🟩🟨🟧🟥⬛⬜3210❌]{5}$/u;
const THRICE_NOTATION_RE = /^p(\d{1,2})\/15:([GYORBW]{5})$/;

const THRICE_EPOCH = "2023-05-01";

const TH_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "3": "G",
  "🟨": "Y",
  "2": "Y",
  "🟧": "O",
  "1": "O",
  "🟥": "R",
  "0": "R",
  "❌": "R",
  "⬛": "B",
  "⬜": "W",
};

const ASCII_TO_TH: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  O: "🟧",
  R: "🟥",
  B: "⬛",
  W: "⬜",
};

const CHAR_POINTS: Record<string, number> = {
  "🟩": 3,
  "🟨": 2,
  "🟧": 1,
  "🟥": 0,
  "⬛": 0,
  "⬜": 0,
};

function sanitizeRow(line: string): string {
  return line.replace(/[\uFE0F\u20E3]/g, "").replace(/[ \t]+/g, "");
}

function scoreFromGrid(row: string): number {
  let pts = 0;
  for (const ch of row) {
    pts += CHAR_POINTS[ch] ?? 0;
  }
  return pts;
}

export const thriceGame: GameDefinition = {
  slug: "thrice",
  name: "Thrice",
  url: "https://thrice.geekswhodrink.com/",
  accentColor: "#8b5cf6",
  icon: "3️⃣",
  description:
    "Answer 5 daily trivia questions with up to 3 clues each for up to 15 points.",
  direction: "higher_better",
  maxScore: 15,
  epochDate: THRICE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawRow = parsed.grid[0];
    if (!rawRow) return "";
    const cleaned = sanitizeRow(rawRow);
    const encodedRow = encodeTokenRows([cleaned], TH_TO_ASCII);
    const points = Math.max(0, Math.min(15, Math.round(parsed.score)));
    return `p${points}/15:${encodedRow}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(THRICE_NOTATION_RE);
    if (!match) return null;

    const points = Number.parseInt(match[1]!, 10);
    if (points < 0 || points > 15) return null;

    const grid = decodeTokenRows(match[2]!, ASCII_TO_TH);
    if (!grid || grid.length !== 1) return null;

    return {
      summaryLabel: `${points}/15`,
      grid,
      metadata: { points },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!THRICE_HINT_RE.test(text)) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const roundCells = new Array<string | null>(5).fill(null);
    let emojiRow: string | null = null;

    for (const line of lines) {
      const roundMatch = line.match(THRICE_ROUND_RE);
      if (roundMatch) {
        const idx = Number.parseInt(roundMatch[1]!, 10) - 1;
        const val = roundMatch[2]!.toUpperCase();
        const ascii = val === "X" ? "R" : TH_TO_ASCII[val];
        if (ascii) {
          roundCells[idx] = ASCII_TO_TH[ascii]!;
        }
        continue;
      }

      const cleaned = sanitizeRow(line);
      if (!emojiRow && THRICE_ROW_RE.test(cleaned)) {
        const encoded = encodeTokenRows([cleaned], TH_TO_ASCII);
        const canonical = decodeTokenRows(encoded, ASCII_TO_TH);
        if (canonical?.[0]) {
          emojiRow = canonical[0];
        }
      }
    }

    if (!emojiRow && roundCells.every((c) => c !== null)) {
      emojiRow = roundCells.join("");
    }
    if (!emojiRow) return null;

    const scoreMatch = text.match(THRICE_SCORE_RE);
    const rawExplicitScore =
      scoreMatch?.[1] ?? scoreMatch?.[2] ?? scoreMatch?.[3];
    const explicitScore =
      rawExplicitScore !== undefined
        ? Number.parseInt(rawExplicitScore, 10)
        : null;
    const points =
      explicitScore !== null && Number.isFinite(explicitScore)
        ? explicitScore
        : scoreFromGrid(emojiRow);
    if (points < 0 || points > 15) return null;

    const parsedDate = parseDateFromText(text);
    let puzzleDate: string;
    let puzzleNumber: number;
    if (parsedDate) {
      puzzleDate = parsedDate;
      puzzleNumber = getPuzzleNumberForDate(THRICE_EPOCH, puzzleDate);
    } else {
      const numMatch = lines[0]?.match(THRICE_NUM_HEADER_RE);
      if (numMatch) {
        puzzleNumber = parseFormattedInt(numMatch[1]!);
        puzzleDate = getPuzzleDateFromEpoch(THRICE_EPOCH, puzzleNumber);
      } else {
        puzzleDate =
          options?.fallbackDate ?? new Date().toISOString().slice(0, 10);
        puzzleNumber = getPuzzleNumberForDate(THRICE_EPOCH, puzzleDate);
      }
    }

    const base: NotationEncodeInput = {
      gameSlug: "thrice",
      puzzleNumber,
      puzzleDate,
      score: points,
      maxScore: 15,
      won: points > 0,
      summaryLabel: `${points}/15`,
      grid: [emojiRow],
      metadata: { points },
    };
    const notation = this.encodeNotation(base);
    if (!THRICE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
