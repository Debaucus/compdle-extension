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

const COSTCODLE_HEADER_RE =
  /^Costcodle(?:\s+Classic)?\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6/i;
const COSTCODLE_STRIPPED_ROW_RE =
  /^(?:[⬆⬇][🟥🟨🟧]|[🟥🟨🟧][⬆⬇]|🟩|✅)$/u;
const COSTCODLE_NOTATION_RE =
  /^([1-6X]):((?:[UD][RYO]|[RYO][UD]|G|C)(?:\/(?:[UD][RYO]|[RYO][UD]|G|C))*)$/;
// Costcodle #1 launched on 2023-09-20 (COSTCODLE_EPOCH_UTC = 2023-09-21 with +2 offset), so puzzle #0 epoch is 2023-09-19
const COSTCODLE_EPOCH = "2023-09-19";

const COSTCODLE_TO_ASCII: Record<string, string> = {
  "⬆": "U",
  "⬇": "D",
  "🟥": "R",
  "🟨": "Y",
  "🟧": "O",
  "🟩": "G",
  "✅": "C",
};

const ASCII_TO_COSTCODLE: Record<string, string> = {
  U: "⬆️",
  D: "⬇️",
  R: "🟥",
  Y: "🟨",
  O: "🟧",
  G: "🟩",
  C: "✅",
};

function sanitizeCostcodleRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

export const costcodleGame: GameDefinition = {
  slug: "costcodle",
  name: "Costcodle",
  url: "https://costcodle.com",
  accentColor: "#e11d48",
  icon: "🛒",
  description:
    "Guess the price of the daily Costco item within 5% in 6 tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: COSTCODLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const outcome = parsed.won ? String(parsed.score) : "X";
    const cleanedGrid = parsed.grid.map(sanitizeCostcodleRow);
    const rows = encodeTokenRows(cleanedGrid, COSTCODLE_TO_ASCII);
    return `${outcome}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(COSTCODLE_NOTATION_RE);
    if (!match) return null;

    const rawAttempts = match[1]!;
    const attempts =
      rawAttempts !== "X" ? Number.parseInt(rawAttempts, 10) : 6;
    const grid = decodeTokenRows(match[2]!, ASCII_TO_COSTCODLE);
    if (!grid) return null;

    return {
      summaryLabel: `${rawAttempts}/6`,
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
      const m = lines[i]?.match(COSTCODLE_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const rawAttempts = headerMatch[2]!.toUpperCase();
    const won = rawAttempts !== "X";
    const score = won ? Number.parseInt(rawAttempts, 10) : 7;
    const attempts = won ? score : 6;

    const grid: string[] = [];
    for (const line of lines.slice(headerIdx + 1)) {
      const stripped = sanitizeCostcodleRow(line);
      if (!COSTCODLE_STRIPPED_ROW_RE.test(stripped)) continue;
      const encoded = encodeTokenRows([stripped], COSTCODLE_TO_ASCII);
      const canonical = decodeTokenRows(encoded, ASCII_TO_COSTCODLE);
      if (canonical && canonical.length === 1) {
        grid.push(canonical[0]!);
      }
    }
    if (grid.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "costcodle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(COSTCODLE_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: `${rawAttempts}/6`,
      grid,
      metadata: { attempts },
    };
    const notation = this.encodeNotation(base);
    if (!COSTCODLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
