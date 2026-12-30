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

// wafflegame.net/numberwaffle (#numbleN X/5, 7x7 grid, 20 swaps)
const NUMBLE_HEADER_RE = /^#?numble\s*#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([0-5X])\/5(?=\s|$)/i;
const NUMBLE_ROW_RE = /^(?:🟩|🟨|⬜|⬛|⭐|🌟){5,7}$/u;
const NUMBLE_NOTATION_RE = /^nm([0-5X]):([GYWBSR]{5,7}(?:\/[GYWBSR]{5,7})*)$/;
const NUMBLE_EPOCH = "2023-03-01";

const TO_ASCII: Record<string, string> = {
  "🟩": "G", "🟨": "Y", "⬜": "W", "⬛": "B", "⭐": "S", "🌟": "R",
};
const TO_EMOJI: Record<string, string> = {
  G: "🟩", Y: "🟨", W: "⬜", B: "⬛", S: "⭐", R: "🌟",
};

function sanitizeRow(line: string): string {
  return line.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

function summarize(won: boolean, stars: number): string {
  return won ? `${stars}/5 ⭐` : "X/5";
}

export const numbleGame: GameDefinition = {
  slug: "numble",
  name: "Number Waffle",
  url: "https://wafflegame.net/numberwaffle",
  accentColor: "#f59e0b",
  icon: "🔢",
  description:
    "Rearrange numbers into intersecting arithmetic equations on a 7×7 waffle grid in 20 swaps.",
  direction: "higher_better",
  maxScore: 5,
  epochDate: NUMBLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const outcome = parsed.won ? String(parsed.score) : "X";
    const cleaned = parsed.grid.map(sanitizeRow);
    const rows = encodeTokenRows(cleaned, TO_ASCII);
    return `nm${outcome}:${rows}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(NUMBLE_NOTATION_RE);
    if (!match) return null;
    const won = match[1] !== "X";
    const stars = won ? Number.parseInt(match[1]!, 10) : 0;
    const grid = decodeTokenRows(match[2]!, TO_EMOJI);
    if (!grid) return null;
    return {
      summaryLabel: summarize(won, stars),
      grid,
      metadata: { stars },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    let hm: RegExpMatchArray | null = null;
    let hIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i]?.match(NUMBLE_HEADER_RE);
      if (m) {
        hm = m;
        hIdx = i;
        break;
      }
    }
    if (!hm || hIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    const rawStars = hm[2]!.toUpperCase();
    const won = rawStars !== "X";
    const score = won ? Number.parseInt(rawStars, 10) : 0;
    const grid = lines
      .slice(hIdx + 1)
      .map(sanitizeRow)
      .filter((line) => NUMBLE_ROW_RE.test(line));
    if (grid.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "numble",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(NUMBLE_EPOCH, puzzleNumber),
      score,
      maxScore: 5,
      won,
      summaryLabel: summarize(won, score),
      grid,
      metadata: { stars: score },
    };
    const notation = this.encodeNotation(base);
    if (!NUMBLE_NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
