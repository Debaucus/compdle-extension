import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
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

const BANDLE_HEADER_RE = /^Bandle\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-7X])\/([67])\b/i;
const BANDLE_COMPACT_ROW_RE = /^[🔉🔊🔈]?([🟥🟨🟧🟩⬜⬛☑]{6,7})$/u;
const BANDLE_NOTATION_RE = /^([1-7X])(?:\/([67]))?:([RYOGWBC]{6,7})$/;
// Bandle #1 launched on 2022-08-19, so puzzle #0 epoch is 2022-08-18
const BANDLE_EPOCH = "2022-08-18";

const BANDLE_TO_ASCII: Record<string, string> = {
  "🟥": "R",
  "🟨": "Y",
  "🟧": "O",
  "🟩": "G",
  "⬜": "W",
  "⬛": "B",
  "☑": "C",
};

const ASCII_TO_BANDLE: Record<string, string> = {
  R: "🟥",
  Y: "🟨",
  O: "🟧",
  G: "🟩",
  W: "⬜",
  B: "⬛",
  C: "☑️",
};

function sanitizeBandleRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

export const bandleGame: GameDefinition = {
  slug: "bandle",
  name: "Bandle",
  url: "https://bandle.app/daily",
  accentColor: "#f43f5e",
  icon: "🎸",
  description: "Guess the song as instruments are added one layer at a time.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: BANDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawRow = parsed.grid[0];
    if (!rawRow) return "";
    const match = sanitizeBandleRow(rawRow).match(BANDLE_COMPACT_ROW_RE);
    if (!match) return "";
    const outcome = parsed.won ? String(parsed.score) : "X";
    const rowAscii = encodeTokenRows([match[1]!], BANDLE_TO_ASCII);
    const maxAttempts =
      parsed.maxScore === 7 || rowAscii.length === 7 ? 7 : 6;
    if (rowAscii.length !== maxAttempts) return "";
    return maxAttempts === 7
      ? `${outcome}/7:${rowAscii}`
      : `${outcome}:${rowAscii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(BANDLE_NOTATION_RE);
    if (!match) return null;
    const rawAttempts = match[1]!;
    const rowAscii = match[3]!;
    const maxAttempts = match[2]
      ? Number.parseInt(match[2], 10)
      : rowAscii.length;
    if (rowAscii.length !== maxAttempts) return null;
    if (
      rawAttempts !== "X" &&
      Number.parseInt(rawAttempts, 10) > maxAttempts
    ) {
      return null;
    }
    const attempts =
      rawAttempts !== "X" ? Number.parseInt(rawAttempts, 10) : maxAttempts;
    const decodedRows = decodeTokenRows(rowAscii, ASCII_TO_BANDLE);
    if (!decodedRows?.[0]) return null;
    return {
      summaryLabel: `${rawAttempts}/${maxAttempts}`,
      grid: [decodedRows[0]],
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
      const m = lines[i]?.match(BANDLE_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const rawAttempts = headerMatch[2]!.toUpperCase();
    const maxAttempts = Number.parseInt(headerMatch[3]!, 10);
    if (
      rawAttempts !== "X" &&
      Number.parseInt(rawAttempts, 10) > maxAttempts
    ) {
      return null;
    }

    let rowMatch: RegExpMatchArray | null = null;
    for (const line of lines.slice(headerIdx + 1)) {
      const m = sanitizeBandleRow(line).match(BANDLE_COMPACT_ROW_RE);
      if (m && Array.from(m[1]!).length === maxAttempts) {
        rowMatch = m;
        break;
      }
    }
    if (!rowMatch) return null;

    const won = rawAttempts !== "X";
    const score = won ? Number.parseInt(rawAttempts, 10) : maxAttempts + 1;
    const attempts = won ? score : maxAttempts;

    const encodedRow = encodeTokenRows([rowMatch[1]!], BANDLE_TO_ASCII);
    const decodedRows = decodeTokenRows(encodedRow, ASCII_TO_BANDLE);
    if (!decodedRows?.[0]) return null;

    const base: NotationEncodeInput = {
      gameSlug: "bandle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(BANDLE_EPOCH, puzzleNumber),
      score,
      maxScore: maxAttempts,
      won,
      summaryLabel: `${rawAttempts}/${maxAttempts}`,
      grid: [decodedRows[0]],
      metadata: { attempts },
    };
    const notation = this.encodeNotation(base);
    if (!BANDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
