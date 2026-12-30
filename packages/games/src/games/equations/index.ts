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

const EQUATIONS_EPOCH = "2024-01-01";

const HEADER_RE = /^Equations\s+puzzle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const ROW_RE = /^(?:🟩\s*🟩\s*🟩|🟥\s*🟥\s*🟥)\s*$/u;
const NOTATION_RE = /^eq(\d{1,2}):([GR]{1,10})$/;

function codesToGrid(codes: string): string[] {
  return [...codes].map((c) => (c === "G" ? "🟩 🟩 🟩" : "🟥 🟥 🟥"));
}

export const equationsGame: GameDefinition = {
  slug: "equations",
  name: "Equations",
  url: "https://www.equations-game.com/",
  accentColor: "#15803d",
  icon: "🧮",
  description:
    "Solve daily addition, multiplication, and exponent challenges by placing the missing numbers.",
  direction: "higher_better",
  maxScore: 3,
  epochDate: EQUATIONS_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const codes = (parsed.grid ?? [])
      .map((line) => (line.includes("🟩") ? "G" : line.includes("🟥") ? "R" : ""))
      .join("");
    if (!codes) return "";
    const correct = [...codes].filter((c) => c === "G").length;
    return `eq${correct}:${codes}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const correct = Number.parseInt(m[1]!, 10);
    const codes = m[2]!;
    return {
      summaryLabel: `${correct}/${codes.length}`,
      grid: codesToGrid(codes),
      metadata: { correct, total: codes.length },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const hIdx = lines.findIndex((l) => HEADER_RE.test(l));
    if (hIdx < 0) return null;
    const hm = lines[hIdx]!.match(HEADER_RE)!;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    const firstRowIdx = lines.findIndex((l, i) => i > hIdx && ROW_RE.test(l));
    if (firstRowIdx < 0) return null;
    const phrase = firstRowIdx > hIdx + 1 ? lines[hIdx + 1]! : "";
    const rawRows = lines.slice(firstRowIdx).filter((l) => ROW_RE.test(l));
    if (rawRows.length === 0) return null;
    const codes = rawRows.map((r) => (r.includes("🟩") ? "G" : "R")).join("");
    const correct = [...codes].filter((c) => c === "G").length;
    const grid = codesToGrid(codes);

    const base: NotationEncodeInput = {
      gameSlug: "equations",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EQUATIONS_EPOCH, puzzleNumber),
      score: correct,
      maxScore: codes.length,
      won: correct === codes.length,
      summaryLabel: `${correct}/${codes.length}`,
      grid,
      metadata: { correct, total: codes.length },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, puzzleTitle: phrase || undefined, notation, notationVersion: 1 };
  },
};
