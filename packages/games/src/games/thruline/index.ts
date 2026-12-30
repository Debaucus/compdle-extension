import { normalizeShareText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^Thruline\s+(\d{4}-\d{2}-\d{2})\s*$/im;
const ROW1_RE = /^((?:⬛️?|🟥|✅){2})\s*$/u;
const ROW2_RE = /^(?:➖){2}((?:⬛️?|🟥|✅))\s*$/u;
const NOTATION_RE = /^thl([1-5X]):([KRG]{5})$/;

function charToAscii(ch: string): string {
  if (ch === "⬛") return "K";
  if (ch === "🟥") return "R";
  if (ch === "✅") return "G";
  return "";
}

function asciiToChar(ch: string): string {
  if (ch === "K") return "⬛";
  if (ch === "R") return "🟥";
  return "✅";
}

function cellsToGrid(cells: string): string[] {
  const c = [...cells].map(asciiToChar);
  return [`${c[0]}${c[1]}`, `➖➖${c[4]}`, `${c[2]}${c[3]}`];
}

export const thrulineGame: GameDefinition = {
  slug: "thruline",
  name: "Thruline",
  url: "https://cyllibi.com/thruline/",
  accentColor: "#dc2626",
  icon: "🔗",
  description:
    "Spot the hidden thread connecting four daily clues in five guesses or fewer.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: "2026-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const cells = String(parsed.metadata?.cells ?? "");
    if (!/^[KRG]{5}$/.test(cells)) return "";
    const tag = parsed.won
      ? String(Math.max(1, Math.min(5, Math.round(parsed.score))))
      : "X";
    return `thl${tag}:${cells}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const tries = won ? Number.parseInt(m[1]!, 10) : 6;
    const cells = m[2]!;
    return {
      summaryLabel: won ? `${tries}/5` : "X/5",
      grid: cellsToGrid(cells),
      metadata: { won, cells },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleDate = hm[1]!;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const lines = text
      .split("\n")
      .map((l) => l.trim().replace(/\uFE0F/g, ""))
      .filter(Boolean);

    const headerIdx = lines.findIndex((l) => HEADER_RE.test(l));
    const r1 = lines[headerIdx + 1]?.match(ROW1_RE);
    const r2 = lines[headerIdx + 2]?.match(ROW2_RE);
    const r3 = lines[headerIdx + 3]?.match(ROW1_RE);
    if (!r1 || !r2 || !r3) return null;

    const c01 = [...r1[1]!].map(charToAscii);
    const c4 = charToAscii(r2[1]!);
    const c23 = [...r3[1]!].map(charToAscii);
    const cells = `${c01[0]}${c01[1]}${c23[0]}${c23[1]}${c4}`;
    if (!/^[KRG]{5}$/.test(cells)) return null;

    const solveIdx = cells.indexOf("G");
    const won = solveIdx !== -1;
    const tries = won ? solveIdx + 1 : 6;

    const base: NotationEncodeInput = {
      gameSlug: "thruline",
      puzzleNumber,
      puzzleDate,
      score: tries,
      maxScore: 5,
      won,
      summaryLabel: won ? `${tries}/5` : "X/5",
      grid: cellsToGrid(cells),
      metadata: { won, cells },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
