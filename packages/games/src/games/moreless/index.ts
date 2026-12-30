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

const MORELESS_HEADER_RE =
  /^More\/Less\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s+\(([^)]+)\))?\s*[—–\-:]\s*(\d+)\s*\/\s*(\d+)\b/i;
const MORELESS_ROW_RE = /^([🟩🟨🟥⬛⬜]+)(?:\s+(.+))?$/u;
const MORELESS_NOTATION_RE =
  /^p(\d+)\/(\d+):([GYRBW]+(?:\/[GYRBW]+)*)$/;

// Verified from lessgames.com: MORELESS_CHALLENGE_START_DATE = "2025-08-29" (#1), so puzzle #0 epoch is 2025-08-28
const MORELESS_EPOCH = "2025-08-28";

const ML_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
  "⬛": "B",
  "⬜": "W",
};

const ASCII_TO_ML: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
  B: "⬛",
  W: "⬜",
};

function stripVs(value: string): string {
  return value.replace(/\uFE0F/g, "");
}

export const morelessGame: GameDefinition = {
  slug: "moreless",
  name: "More/less",
  url: "https://lessgames.com/moreless",
  accentColor: "#10b981",
  icon: "⚖️",
  description:
    "Compare daily stats across categories and pick which item has more or less.",
  direction: "higher_better",
  maxScore: 25,
  epochDate: MORELESS_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const cleanedRows = parsed.grid.map((row) =>
      stripVs(row).replace(/[ \t]+/g, ""),
    );
    const rows = encodeTokenRows(cleanedRows, ML_TO_ASCII);
    const points = Math.max(0, Math.round(parsed.score));
    const totalRounds = Math.max(1, Math.round(parsed.maxScore));
    return `p${points}/${totalRounds}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(MORELESS_NOTATION_RE);
    if (!match) return null;

    const points = Number.parseInt(match[1]!, 10);
    const totalRounds = Number.parseInt(match[2]!, 10);
    if (totalRounds <= 0 || points > totalRounds) return null;

    const grid = decodeTokenRows(match[3]!, ASCII_TO_ML);
    if (!grid || grid.length === 0 || grid.length > 10) return null;

    return {
      summaryLabel: `${points}/${totalRounds}`,
      grid,
      metadata: { points, totalRounds },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let headerMatch: RegExpMatchArray | null = null;
    let headerIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i]?.match(MORELESS_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const points = Number.parseInt(headerMatch[3]!, 10);
    const totalRounds = Number.parseInt(headerMatch[4]!, 10);
    if (totalRounds <= 0 || points < 0 || points > totalRounds) return null;

    const grid: string[] = [];
    for (const line of lines.slice(headerIdx + 1)) {
      const m = stripVs(line).match(MORELESS_ROW_RE);
      if (!m) continue;
      const encoded = encodeTokenRows([m[1]!], ML_TO_ASCII);
      const canonical = decodeTokenRows(encoded, ASCII_TO_ML);
      if (canonical && canonical.length === 1) {
        grid.push(canonical[0]!);
      }
      if (grid.length === 10) break;
    }
    if (grid.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "moreless",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(MORELESS_EPOCH, puzzleNumber),
      score: points,
      maxScore: totalRounds,
      won: points > 0,
      summaryLabel: `${points}/${totalRounds}`,
      grid,
      metadata: { points, totalRounds },
    };
    const notation = this.encodeNotation(base);
    if (!MORELESS_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
