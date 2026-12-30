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

const TRADLE_HEADER_RE = /^#?Tradle\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6/i;
const TRADLE_STRIPPED_ROW_RE = /^[🟩🟨⬜⬛]{5}[⬆↗➡↘⬇↙⬅↖🎉]$/u;
const TRADLE_NOTATION_RE =
  /^([1-6X]):([GYWB]{5}[UERSDLANP](?:\/[GYWB]{5}[UERSDLANP])*)$/;
// Tradle #1 launched on 2022-03-07, so puzzle #0 epoch is 2022-03-06
const TRADLE_EPOCH = "2022-03-06";

const TRADLE_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "⬜": "W",
  "⬛": "B",
  "⬆": "U",
  "↗": "E",
  "➡": "R",
  "↘": "S",
  "⬇": "D",
  "↙": "L",
  "⬅": "A",
  "↖": "N",
  "🎉": "P",
};

const ASCII_TO_TRADLE: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  W: "⬜",
  B: "⬛",
  U: "⬆️",
  E: "↗️",
  R: "➡️",
  S: "↘️",
  D: "⬇️",
  L: "↙️",
  A: "⬅️",
  N: "↖️",
  P: "🎉",
};

function sanitizeTradleRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

export const tradleGame: GameDefinition = {
  slug: "tradle",
  name: "Tradle",
  url: "https://games.oec.world/en/tradle/",
  accentColor: "#0284c7",
  icon: "🚢",
  description: "Guess the country from its export treemap in 6 tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: TRADLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const outcome = parsed.won ? String(parsed.score) : "X";
    const cleanedGrid = parsed.grid.map(sanitizeTradleRow);
    const rows = encodeTokenRows(cleanedGrid, TRADLE_TO_ASCII);
    return `${outcome}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(TRADLE_NOTATION_RE);
    if (!match) return null;

    const rawAttempts = match[1]!;
    const attempts =
      rawAttempts !== "X" ? Number.parseInt(rawAttempts, 10) : 6;
    const grid = decodeTokenRows(match[2]!, ASCII_TO_TRADLE);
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
      const m = lines[i]?.match(TRADLE_HEADER_RE);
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
      const stripped = sanitizeTradleRow(line);
      if (!TRADLE_STRIPPED_ROW_RE.test(stripped)) continue;
      const encoded = encodeTokenRows([stripped], TRADLE_TO_ASCII);
      const canonical = decodeTokenRows(encoded, ASCII_TO_TRADLE);
      if (canonical && canonical.length === 1) {
        grid.push(canonical[0]!);
      }
    }
    if (grid.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "tradle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(TRADLE_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: `${rawAttempts}/6`,
      grid,
      metadata: { attempts },
    };
    const notation = this.encodeNotation(base);
    if (!TRADLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
