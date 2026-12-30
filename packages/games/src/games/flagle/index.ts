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

// main.bb7c8fe8.js: s = dayjs("2022-02-21")
const FLAGLE_EPOCH = "2022-02-21";

const HEADER_RE =
  /^#Flagle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s+\((\d{2})\.(\d{2})\.(\d{4})\))?\s+([1-6X])\/6\b/im;
const ROW_RE = /^((?:🟩|🟥){3})\s*$/u;
const NOTATION_RE = /^fl([1-6X])\/6:([GR]{6})$/;

function toAscii(rows: string[]): string {
  return rows
    .join("")
    .replaceAll("🟩", "G")
    .replaceAll("🟥", "R");
}

function toGrid(ascii: string): string[] {
  const chars = [...ascii].map((ch) => (ch === "G" ? "🟩" : "🟥"));
  return [chars.slice(0, 3).join(""), chars.slice(3, 6).join("")];
}

export const flagleGame: GameDefinition = {
  slug: "flagle",
  name: "Flagle",
  url: "https://www.flagle.io/",
  accentColor: "#059669",
  icon: "🚩",
  description:
    "Guess the daily country from a gradually revealed 6-tile flag grid in up to 6 tries by Teuteuf Games.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: FLAGLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = toAscii(parsed.grid);
    if (!/^[GR]{6}$/.test(ascii)) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    return `fl${tag}/6:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    return {
      summaryLabel: `${m[1]}/6`,
      grid: toGrid(m[2]!),
      metadata: { won, guesses: won ? Number.parseInt(m[1]!, 10) : 7 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 0) return null;
    const rows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (rows.length !== 2) return null;
    const ascii = toAscii(rows);
    if (!/^[GR]{6}$/.test(ascii)) return null;

    const won = hm[5] !== "X";
    const score = won ? Number.parseInt(hm[5]!, 10) : 7;
    const puzzleDate =
      hm[2] && hm[3] && hm[4]
        ? `${hm[4]}-${hm[3]}-${hm[2]}`
        : getPuzzleDateFromEpoch(FLAGLE_EPOCH, puzzleNumber);

    const base: NotationEncodeInput = {
      gameSlug: "flagle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: `${hm[5]}/6`,
      grid: toGrid(ascii),
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
