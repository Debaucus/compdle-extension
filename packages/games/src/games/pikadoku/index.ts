import { normalizeShareText } from "../../normalize.js";
import type {
  ComparableScore,
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// Verified against live pikadoku.dentotino.com bundle: Be("2024-11-05") start date
const PIKADOKU_EPOCH = "2024-11-05";

const HEADER_RE = /^Pikadoku\s+(\d{4}-\d{2}-\d{2})\s*$/im;
const LIVES_RE = /^LIVES\s+LEFT:\s*([0-6])\/6\s*$/im;
const ROW_RE = /^[🟩⬜⬛]{3}$/u;
const NOTATION_RE = /^pkd([0-9])l([0-6]):([GW]{3}\/[GW]{3}\/[GW]{3})$/;

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => (ch === "🟩" ? "G" : "W"))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => (ch === "G" ? "🟩" : "⬜")).join("");
}

function countGreen(rows: readonly string[]): number {
  let n = 0;
  for (const r of rows) {
    for (const ch of r) if (ch === "G") n += 1;
  }
  return n;
}

function extractLives(entry: ComparableScore): number {
  const m = entry.notation?.match(NOTATION_RE);
  return m ? Number.parseInt(m[2]!, 10) : 0;
}

export const pikadokuGame: GameDefinition = {
  slug: "pikadoku",
  name: "Pikadoku",
  url: "https://pikadoku.dentotino.com/",
  accentColor: "#ec4899",
  icon: "⚡",
  description:
    "Fill a daily 3×3 Pokémon trivia grid with matching answers before running out of your 6 lives.",
  direction: "higher_better",
  maxScore: 9,
  epochDate: PIKADOKU_EPOCH,
  notationVersion: 1,
  compareScores(a, b) {
    if (a.score !== b.score) return b.score - a.score;
    return extractLives(b) - extractLives(a);
  },
  encodeNotation(parsed: NotationEncodeInput): string {
    const asciiRows = (parsed.grid ?? []).map(rowToAscii);
    if (asciiRows.length !== 3 || asciiRows.some((r) => r.length !== 3)) return "";
    const solved = countGreen(asciiRows);
    const lives = Math.max(0, Math.min(6, Math.round(Number(parsed.metadata?.livesLeft ?? 0))));
    return `pkd${solved}l${lives}:${asciiRows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const solved = Number.parseInt(m[1]!, 10);
    const livesLeft = Number.parseInt(m[2]!, 10);
    const asciiRows = m[3]!.split("/");
    if (countGreen(asciiRows) !== solved) return null;
    return {
      summaryLabel: `${solved}/9 (${livesLeft}/6 lives)`,
      grid: asciiRows.map(asciiToRow),
      metadata: { livesLeft, solved },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const lm = text.match(LIVES_RE);
    if (!hm || !lm) return null;

    const puzzleDate = hm[1]!;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const livesLeft = Number.parseInt(lm[1]!, 10);

    const gridLines = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (gridLines.length !== 3) return null;

    const asciiRows = gridLines.map(rowToAscii);
    const solved = countGreen(asciiRows);
    const won = solved === 9;

    const base: NotationEncodeInput = {
      gameSlug: "pikadoku",
      puzzleNumber,
      puzzleDate,
      score: solved,
      maxScore: 9,
      won,
      summaryLabel: `${solved}/9 (${livesLeft}/6 lives)`,
      grid: asciiRows.map(asciiToRow),
      metadata: { livesLeft, solved },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
