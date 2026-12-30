import { encodeTokenRows } from "../../notation.js";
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

const FRAMED_HEADER_RE = /^Framed\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))$/i;
const FRAMED_COMPACT_ROW_RE = /^🎥([🟥🟩⬛⬜]{6})$/u;
const FRAMED_NOTATION_RE = /^[RGBW]{6}$/;
// Framed #1 launched on 2022-03-11, so puzzle #0 epoch is 2022-03-10
const FRAMED_EPOCH = "2022-03-10";

const FRAMED_TO_ASCII: Record<string, string> = {
  "🟥": "R",
  "🟩": "G",
  "⬛": "B",
  "⬜": "W",
};

const ASCII_TO_FRAMED: Record<string, string> = {
  R: "🟥",
  G: "🟩",
  B: "⬛",
  W: "⬜",
};

function sanitizeFramedRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

function summarizeFramed(squares: readonly string[]): {
  won: boolean;
  score: number;
  attempts: number;
  summaryLabel: string;
  grid: string[];
} {
  const greenIdx = squares.indexOf("🟩");
  const won = greenIdx !== -1;
  const score = won ? greenIdx + 1 : 7;
  const attempts = won ? score : 6;
  const summaryLabel = won ? `${score}/6` : "X/6";
  const grid = [`🎥 ${squares.join(" ")}`];
  return { won, score, attempts, summaryLabel, grid };
}

export const framedGame: GameDefinition = {
  slug: "framed",
  name: "Framed",
  url: "https://framed.wtf",
  accentColor: "#ef4444",
  icon: "🎥",
  description: "Guess the movie from 6 daily still frames.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: FRAMED_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawRow = parsed.grid[0];
    if (!rawRow) return "";
    const match = sanitizeFramedRow(rawRow).match(FRAMED_COMPACT_ROW_RE);
    if (!match) return "";
    return encodeTokenRows([match[1]!], FRAMED_TO_ASCII);
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1 || !FRAMED_NOTATION_RE.test(notation)) return null;
    const squares: string[] = [];
    for (const ch of notation) {
      const emoji = ASCII_TO_FRAMED[ch];
      if (!emoji) return null;
      squares.push(emoji);
    }
    const { attempts, summaryLabel, grid } = summarizeFramed(squares);
    return {
      summaryLabel,
      grid,
      metadata: { attempts },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let headerMatch: RegExpMatchArray | null = null;
    let headerIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i]?.match(FRAMED_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    let rowMatch: RegExpMatchArray | null = null;
    for (const line of lines.slice(headerIdx + 1)) {
      const m = sanitizeFramedRow(line).match(FRAMED_COMPACT_ROW_RE);
      if (m) {
        rowMatch = m;
        break;
      }
    }
    if (!rowMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const squares = Array.from(rowMatch[1]!);
    const { won, score, attempts, summaryLabel, grid } =
      summarizeFramed(squares);

    const base: NotationEncodeInput = {
      gameSlug: "framed",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(FRAMED_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel,
      grid,
      metadata: { attempts },
    };
    const notation = this.encodeNotation(base);
    if (!FRAMED_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
