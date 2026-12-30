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

const HALFSIES_REJECT_RE = /^halfsies\s+bonus\s+thirds\b/im;
const HALFSIES_HEADER_RE =
  /^halfsies\s+no\.\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*[·•\-–—]\s*(\d{1,2}(?:\.\d{1,2})?)%\s*off(?:\s*[·•\-–—]\s*[^\n]+)?$/im;
const HALFSIES_ROUND_LINE_RE =
  /^([🟩🟨🟧🟥])\s+\S+.*(?:\d{1,2}(?:\.\d)?\s*\/\s*\d{1,2}(?:\.\d)?|time['’]s\s+up)/iu;
const HALFSIES_COMPACT_ROW_RE = /^[🟩🟨🟧🟥]{1,10}$/u;
const HALFSIES_TIME_UP_RE = /time['’]s\s+up/iu;
const HALFSIES_NOTATION_RE = /^h(\d{1,2}(?:\.\d{1,2})?):([GYOR]{1,10})$/;

const HALFSIES_EPOCH = "2026-09-21";

const HF_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟧": "O",
  "🟥": "R",
};

const ASCII_TO_HF: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  O: "🟧",
  R: "🟥",
};

function sanitizeRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

export const halfsiesGame: GameDefinition = {
  slug: "halfsies",
  name: "Halfsies",
  url: "https://halfsies.dev/",
  accentColor: "#1f9d5b",
  icon: "🔪",
  description:
    "Slice 5 daily objects as close to a 50/50 split as possible - lowest average % off wins.",
  direction: "lower_better",
  maxScore: 50,
  epochDate: HALFSIES_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rawRow = parsed.grid[0];
    if (!rawRow) return "";
    const cleaned = sanitizeRow(rawRow);
    const encoded = encodeTokenRows([cleaned], HF_TO_ASCII);
    if (!/^[GYOR]{1,10}$/.test(encoded)) return "";
    const avgOff = Math.max(0, Math.min(50, Number(parsed.score.toFixed(1))));
    return `h${avgOff.toFixed(1)}:${encoded}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(HALFSIES_NOTATION_RE);
    if (!match) return null;

    const avgOff = Number(Number.parseFloat(match[1]!).toFixed(1));
    if (!Number.isFinite(avgOff) || avgOff < 0 || avgOff > 50) return null;

    const grid = decodeTokenRows(match[2]!, ASCII_TO_HF);
    if (!grid || grid.length !== 1) return null;

    return {
      summaryLabel: `${avgOff.toFixed(1)}% off`,
      grid,
      metadata: { avgOff },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (HALFSIES_REJECT_RE.test(text)) return null;

    const headerMatch = text.match(HALFSIES_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (puzzleNumber <= 0) return null;

    const avgOff = Number(Number.parseFloat(headerMatch[2]!).toFixed(1));
    if (!Number.isFinite(avgOff) || avgOff < 0 || avgOff > 50) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const roundSquares: string[] = [];
    let roundLinesCount = 0;
    let timedOutCount = 0;
    let compactRow: string | null = null;

    for (const line of lines) {
      const rm = line.match(HALFSIES_ROUND_LINE_RE);
      if (rm) {
        roundLinesCount += 1;
        roundSquares.push(rm[1]!);
        if (HALFSIES_TIME_UP_RE.test(line)) {
          timedOutCount += 1;
        }
        continue;
      }
      const cleaned = sanitizeRow(line);
      if (!compactRow && HALFSIES_COMPACT_ROW_RE.test(cleaned)) {
        compactRow = cleaned;
      }
    }

    const row =
      roundSquares.length > 0 ? roundSquares.join("") : (compactRow ?? "");
    if (!row || row.length > 10) return null;
    const asciiCheck = encodeTokenRows([row], HF_TO_ASCII);
    if (!/^[GYOR]{1,10}$/.test(asciiCheck)) return null;

    const won =
      !(roundLinesCount > 0 && timedOutCount === roundLinesCount) &&
      avgOff < 50;
    const puzzleDate = getPuzzleDateFromEpoch(HALFSIES_EPOCH, puzzleNumber);

    const base: NotationEncodeInput = {
      gameSlug: "halfsies",
      puzzleNumber,
      puzzleDate,
      score: avgOff,
      maxScore: 50,
      won,
      summaryLabel: `${avgOff.toFixed(1)}% off`,
      grid: [row],
      metadata: { avgOff },
    };

    const notation = this.encodeNotation(base);
    if (!HALFSIES_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
