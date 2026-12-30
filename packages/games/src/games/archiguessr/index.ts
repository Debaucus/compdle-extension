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

// Verified against live archiguesser.com bundle:
// STARTING_DATE = [2022, 6, 1] (UTC July 1, 2022 = day #0; day #1 = 2022-07-02)
const ARCHIGUESSR_EPOCH = "2022-07-01";

const HEADER_RE = /^ArchiGuesser\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const ROW_RE = /^🏛\s*((?:[🟥🟩⬛]\s*){3,6})$/u;
const NOTATION_RE = /^arg([1-6X])m([36]):([RGB]{3,6})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟥": "R",
  "🟩": "G",
  "⬛": "B",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  R: "🟥",
  G: "🟩",
  B: "⬛",
};

function rowToAscii(raw: string): string {
  return [...raw.replace(/[\uFE0F\s]+/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => ASCII_TO_EMOJI[ch] ?? "⬛").join(" ");
}

export const archiguessrGame: GameDefinition = {
  slug: "archiguessr",
  name: "ArchiGuesser",
  url: "https://archiguesser.com/",
  accentColor: "#475569",
  icon: "🏛️",
  description:
    "Guess the daily architectural project from progressive photos in up to 6 tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: ARCHIGUESSR_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = rowToAscii(parsed.grid?.[0] ?? "");
    if (ascii.length < 3 || ascii.length > 6) return "";
    const maxTries = ascii.length <= 3 ? 3 : 6;
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    return `arg${tag}m${maxTries}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const maxTries = Number.parseInt(m[2]!, 10);
    return {
      summaryLabel: won ? `${m[1]}/${maxTries}` : `X/${maxTries}`,
      grid: [asciiToRow(m[3]!)],
      metadata: { won, maxTries },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const puzzleDate = getPuzzleDateFromEpoch(ARCHIGUESSR_EPOCH, puzzleNumber);

    const lines = text.split("\n").map((l) => l.trim().replace(/\uFE0F/g, ""));
    let rowMatch: RegExpMatchArray | null = null;
    for (const line of lines) {
      const m = line.match(ROW_RE);
      if (m) {
        rowMatch = m;
        break;
      }
    }
    if (!rowMatch) return null;

    const ascii = rowToAscii(rowMatch[1]!);
    if (ascii.length < 3 || ascii.length > 6) return null;
    const maxTries = ascii.length <= 3 ? 3 : 6;
    const winIdx = ascii.indexOf("G");
    const won = winIdx !== -1;
    const score = won ? winIdx + 1 : maxTries + 1;

    const base: NotationEncodeInput = {
      gameSlug: "archiguessr",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: maxTries,
      won,
      summaryLabel: won ? `${score}/${maxTries}` : `X/${maxTries}`,
      grid: [asciiToRow(ascii)],
      metadata: { won, maxTries },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
