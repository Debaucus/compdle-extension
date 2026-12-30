import {
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  ComparableScore,
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// Verified against live pokegrid.net chunk 206: #1 is Dec 4, 2023 -> epoch (#0) is 2023-12-03
const POKEGRID_EPOCH = "2023-12-03";

const HEADER_RE = /^PokeGrid\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*[-–—]\s*([0-9])\/9\s*$/im;
const RARITY_RE = /^Rarity:\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const CELL_TOKEN_RE = /(?:⬜|⬛|🟩|🟨|🟦|🟪|🔮)/gu;
const NOTATION_RE = /^pkg([0-9])r(\d+)(a)?:([WGYBPU]{3}\/[WGYBPU]{3}\/[WGYBPU]{3})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "⬜": "W",
  "⬛": "W",
  "🟩": "G",
  "🟨": "Y",
  "🟦": "B",
  "🟪": "P",
  "🔮": "U",
};

const ASCII_TO_EMOJI: Record<string, string> = {
  W: "⬜",
  G: "🟩",
  Y: "🟨",
  B: "🟦",
  P: "🟪",
  U: "🔮",
};

function rowToAscii(line: string): string | null {
  const matches = line.replace(/\uFE0F/g, "").match(CELL_TOKEN_RE);
  if (!matches || matches.length !== 3) return null;
  return matches.map((m) => EMOJI_TO_ASCII[m] ?? "W").join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => ASCII_TO_EMOJI[ch] ?? "⬜").join("");
}

function countFilled(rows: readonly string[]): number {
  let n = 0;
  for (const r of rows) {
    for (const ch of r) if (ch !== "W") n += 1;
  }
  return n;
}

function extractRarity(entry: ComparableScore): number | null {
  const m = entry.notation?.match(NOTATION_RE);
  return m ? Number.parseInt(m[2]!, 10) : null;
}

export const pokegridGame: GameDefinition = {
  slug: "pokegrid",
  name: "PokeGrid",
  url: "https://pokegrid.net/",
  accentColor: "#dc2626",
  icon: "🔴",
  description:
    "Fill a daily 3×3 Pokémon trivia grid with unique, rare picks matching each row and column.",
  direction: "higher_better",
  maxScore: 9,
  epochDate: POKEGRID_EPOCH,
  notationVersion: 1,
  compareScores(a, b) {
    if (a.score !== b.score) return b.score - a.score;
    const ra = extractRarity(a);
    const rb = extractRarity(b);
    if (ra !== null && rb !== null && ra !== rb) return ra - rb;
    return 0;
  },
  encodeNotation(parsed: NotationEncodeInput): string {
    const asciiRows: string[] = [];
    for (const row of parsed.grid ?? []) {
      const a = rowToAscii(row);
      if (!a) return "";
      asciiRows.push(a);
    }
    if (asciiRows.length !== 3) return "";
    const correct = countFilled(asciiRows);
    const rarity = Math.max(0, Math.round(Number(parsed.metadata?.rarity ?? 0)));
    const arch = parsed.metadata?.archive === true ? "a" : "";
    return `pkg${correct}r${rarity}${arch}:${asciiRows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const correct = Number.parseInt(m[1]!, 10);
    const rarity = Number.parseInt(m[2]!, 10);
    const archive = m[3] === "a";
    const asciiRows = m[4]!.split("/");
    if (countFilled(asciiRows) !== correct) return null;
    return {
      summaryLabel: `${correct}/9 (Rarity ${rarity})`,
      grid: asciiRows.map(asciiToRow),
      metadata: { correct, rarity, archive },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = text.match(RARITY_RE);
    if (!hm || !rm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const puzzleDate = getPuzzleDateFromEpoch(POKEGRID_EPOCH, puzzleNumber);
    const headerCorrect = Number.parseInt(hm[2]!, 10);
    const rarity = parseFormattedInt(rm[1]!);
    const archive = /from the archives/i.test(text);

    const asciiRows: string[] = [];
    for (const line of text.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const a = rowToAscii(trimmed);
      if (a) asciiRows.push(a);
    }
    if (asciiRows.length !== 3) return null;

    const correct = countFilled(asciiRows);
    if (correct !== headerCorrect) return null;
    const won = correct === 9;

    const base: NotationEncodeInput = {
      gameSlug: "pokegrid",
      puzzleNumber,
      puzzleDate,
      score: correct,
      maxScore: 9,
      won,
      summaryLabel: `${correct}/9 (Rarity ${rarity})`,
      grid: asciiRows.map(asciiToRow),
      metadata: { correct, rarity, archive },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
