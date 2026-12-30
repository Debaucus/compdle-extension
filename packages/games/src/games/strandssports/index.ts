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

// Strands: Sports Edition #1 launched on 2026-10-21
const STRANDS_SPORTS_EPOCH = "2026-10-20";

const HEADER_RE = /^Strands:\s+Sports\s+Edition\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const ROW_RE = /^(?:[🟢🟠💡](?:\s+[🟢🟠💡])*)$/u;
const NOTATION_RE = /^ssp:([GOH]+(?:\/[GOH]+)*)$/;

function rowToAscii(line: string): string {
  return [...line.replace(/\s+|\uFE0F/g, "")]
    .map((ch) => (ch === "🟢" ? "G" : ch === "🟠" ? "O" : ch === "💡" ? "H" : ""))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code]
    .map((ch) => (ch === "G" ? "🟢" : ch === "O" ? "🟠" : "💡"))
    .join(" ");
}

function summarize(hints: number): string {
  if (hints === 0) return "No hints";
  if (hints === 1) return "1 hint";
  return `${hints} hints`;
}

export const strandssportsGame: GameDefinition = {
  slug: "strandssports",
  name: "Strands: Sports Edition",
  url: "https://www.nytimes.com/athletic/strands-sports-edition/",
  accentColor: "#16a34a",
  icon: "🏟️",
  description:
    "Uncover hidden sports-themed words and the spangram across The Athletic's daily letter grid.",
  direction: "lower_better",
  maxScore: 10,
  epochDate: STRANDS_SPORTS_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = (parsed.grid ?? []).map(rowToAscii);
    if (rows.length === 0 || rows.some((r) => r.length === 0)) return "";
    return `ssp:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const rawRows = m[1]!.split("/");
    let hints = 0;
    let words = 0;
    for (const ch of m[1]!) {
      if (ch === "H") hints += 1;
      else if (ch === "G" || ch === "O") words += 1;
    }
    return {
      summaryLabel: summarize(hints),
      grid: rawRows.map(asciiToRow),
      metadata: { hints, words },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText).replace(/\u200B/g, "");
    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const hm = lines.find((l) => HEADER_RE.test(l))?.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    const rawRows = lines.filter((l) => ROW_RE.test(l));
    if (rawRows.length === 0) return null;

    const asciiRows = rawRows.map(rowToAscii);
    let hints = 0;
    let words = 0;
    for (const row of asciiRows) {
      for (const ch of row) {
        if (ch === "H") hints += 1;
        else if (ch === "G" || ch === "O") words += 1;
      }
    }

    const base: NotationEncodeInput = {
      gameSlug: "strandssports",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(STRANDS_SPORTS_EPOCH, puzzleNumber),
      score: hints,
      maxScore: 10,
      won: true,
      summaryLabel: summarize(hints),
      grid: asciiRows.map(asciiToRow),
      metadata: { hints, words },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
