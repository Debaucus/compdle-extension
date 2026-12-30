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

// dogdle.org/app.js: epoch = new Date(2025, 0, 1) (#0), #1 = 2025-01-02
const EPOCH = "2025-01-01";

const HEADER_RE = /^DOGDLE\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const OUTCOME_RE = /^(Won(?:\s+in\s+(\d+))?|Lost)\s*$/im;
const ROW_RE = /^(?:(?:🟩|🟨|⬛)\uFE0F?){3,8}$/u;
const NOTATION_RE = /^dgl(\d+|X):([GYB]{3,8}(?:\/[GYB]{3,8})*)$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "⬛": "B",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  B: "⬛",
};

function rowToAscii(row: string): string {
  return [...row.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

export const dogdleGame: GameDefinition = {
  slug: "dogdle",
  name: "DOGDLE",
  url: "https://dogdle.org/",
  accentColor: "#f59e0b",
  icon: "🐶",
  description:
    "Guess the daily dog breed using trait comparisons in this daily pet puzzle.",
  direction: "lower_better",
  maxScore: 10,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const tag = parsed.won ? String(Math.max(1, Math.round(parsed.score))) : "X";
    const rows = parsed.grid.map(rowToAscii).filter((r) => r.length >= 3 && r.length <= 8);
    if (rows.length === 0) return "";
    return `dgl${tag}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const guesses = won ? Number.parseInt(m[1]!, 10) : 0;
    const rows = m[2]!
      .split("/")
      .map((r) => [...r].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(""));
    return {
      summaryLabel: won ? `${guesses} ${guesses === 1 ? "guess" : "guesses"}` : "X",
      grid: rows,
      metadata: { won, guesses: won ? guesses : rows.length },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const om = text.match(OUTCOME_RE);
    if (!hm || !om) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const gridAscii = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l))
      .map(rowToAscii);
    if (gridAscii.length === 0) return null;

    const won = /^Won/i.test(om[1]!);
    const guesses = won
      ? om[2]
        ? Number.parseInt(om[2], 10)
        : gridAscii.length
      : Math.max(gridAscii.length, 11);
    const canonicalGrid = gridAscii.map((r) =>
      [...r].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join(""),
    );

    const base: NotationEncodeInput = {
      gameSlug: "dogdle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score: guesses,
      maxScore: 10,
      won,
      summaryLabel: won ? `${guesses} ${guesses === 1 ? "guess" : "guesses"}` : "X",
      grid: canonicalGrid,
      metadata: { won, guesses },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
