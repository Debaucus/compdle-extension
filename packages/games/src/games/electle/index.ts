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

// shareResults() computes diffDays from new Date("2026-02-21")
const ELECTLE_EPOCH = "2026-02-21";

const HEADER_RE = /^(?:🏛️?\s*)?Electle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/imu;
const ROW_RE = /^(🌍✅|🌍🟡|🌍❌)\s+(✅|↑|↓|⬆️|⬇️)\s*$/u;
const NOTATION_RE = /^el(\d{1,2}):([GYX][EUD](?:\/[GYX][EUD]){0,19})$/;

function encodeRow(c: string, y: string): string {
  const cc = c === "🌍✅" ? "G" : c === "🌍🟡" ? "Y" : "X";
  const yc = y === "✅" ? "E" : y.startsWith("↑") || y.startsWith("⬆") ? "U" : "D";
  return `${cc}${yc}`;
}

function decodeRow(pair: string): string {
  const cc = pair[0] === "G" ? "🌍✅" : pair[0] === "Y" ? "🌍🟡" : "🌍❌";
  const yc = pair[1] === "E" ? "✅" : pair[1] === "U" ? "↑" : "↓";
  return `${cc} ${yc}`;
}

export const electleGame: GameDefinition = {
  slug: "electle",
  name: "Electle",
  url: "https://electle.fun/",
  accentColor: "#1d4ed8",
  icon: "🏛️",
  description:
    "Identify the daily country and election year from the highlighted map clues: narrow both region and year.",
  direction: "lower_better",
  maxScore: 10,
  epochDate: ELECTLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const tokens: string[] = [];
    for (const line of parsed.grid) {
      const m = line.match(ROW_RE);
      if (!m) return "";
      tokens.push(encodeRow(m[1]!, m[2]!));
    }
    if (tokens.length === 0) return "";
    return `el${tokens.length}:${tokens.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const rows = m[2]!.split("/").map(decodeRow);
    const guesses = rows.length;
    return {
      summaryLabel: `${guesses} ${guesses === 1 ? "guess" : "guesses"}`,
      grid: rows,
      metadata: { guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const rows: string[] = [];
    for (const rawLine of text.split("\n")) {
      const m = rawLine.trim().match(ROW_RE);
      if (m) rows.push(decodeRow(encodeRow(m[1]!, m[2]!)));
    }
    if (rows.length === 0) return null;
    const guesses = rows.length;

    const base: NotationEncodeInput = {
      gameSlug: "electle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(ELECTLE_EPOCH, puzzleNumber),
      score: guesses,
      maxScore: 10,
      won: true,
      summaryLabel: `${guesses} ${guesses === 1 ? "guess" : "guesses"}`,
      grid: rows,
      metadata: { guesses },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
