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

// main-LMKAGK5A.js: epoch new Date(2025, 0, 26) => #1 is 2025-01-26, so #0 epoch is 2025-01-25
const GEOCONNECTIONS_EPOCH = "2025-01-25";

const HEADER_RE = /^GeoConnections\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/im;
const ROW_RE = /^((?:🟨|🟩|🟦|🟪|🟧){4})\s*$/u;
const NOTATION_RE = /^gn(\d{1,2}):([YGBPO]{4}(?:\/[YGBPO]{4}){0,19})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟨": "Y", "🟩": "G", "🟦": "B", "🟪": "P", "🟧": "O",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  Y: "🟨", G: "🟩", B: "🟦", P: "🟪", O: "🟧",
};

function rowToAscii(row: string): string {
  return [...row].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
}

function asciiToRow(ascii: string): string {
  return [...ascii].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
}

function evaluateRows(asciiRows: string[]): { solved: number; mistakes: number; won: boolean } {
  let solved = 0;
  let mistakes = 0;
  for (const r of asciiRows) {
    if (r[0] === r[1] && r[1] === r[2] && r[2] === r[3]) solved += 1;
    else mistakes += 1;
  }
  return { solved, mistakes, won: solved >= 4 };
}

export const geoconnectionsGame: GameDefinition = {
  slug: "geoconnections",
  name: "GeoConnections",
  url: "https://geoconnections.net/",
  accentColor: "#2563eb",
  icon: "🌍",
  description:
    "Group 16 geography clues into 4 hidden categories by Teuteuf Games: rank by fewest mistakes.",
  direction: "lower_better",
  maxScore: 8,
  epochDate: GEOCONNECTIONS_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const asciiRows = parsed.grid.map(rowToAscii);
    if (asciiRows.length === 0 || asciiRows.some((r) => r.length !== 4)) return "";
    const { mistakes } = evaluateRows(asciiRows);
    return `gn${mistakes}:${asciiRows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const asciiRows = m[2]!.split("/");
    const { solved, mistakes, won } = evaluateRows(asciiRows);
    const summaryLabel = won
      ? mistakes === 0
        ? "Perfect (0 mistakes)"
        : `${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"}`
      : `X (${solved}/4)`;
    return {
      summaryLabel,
      grid: asciiRows.map(asciiToRow),
      metadata: { solved, mistakes, won },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const rows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (rows.length === 0) return null;
    const asciiRows = rows.map(rowToAscii);
    if (asciiRows.some((r) => r.length !== 4)) return null;

    const { solved, mistakes, won } = evaluateRows(asciiRows);
    const summaryLabel = won
      ? mistakes === 0
        ? "Perfect (0 mistakes)"
        : `${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"}`
      : `X (${solved}/4)`;

    const base: NotationEncodeInput = {
      gameSlug: "geoconnections",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(GEOCONNECTIONS_EPOCH, puzzleNumber),
      score: won ? mistakes : 9,
      maxScore: 8,
      won,
      summaryLabel,
      grid: asciiRows.map(asciiToRow),
      metadata: { solved, mistakes, won },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
