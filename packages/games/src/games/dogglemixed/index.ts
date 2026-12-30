import {
  FORMATTED_INT_SOURCE,
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseFormattedInt,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  ComparableScore,
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// doggle.app dailyDogs: #1479 = 2026-12-23, #1485 = 2026-12-29, #1486 = 2026-12-30
// => #1 = 2022-12-06, epoch (#0) = 2022-12-05
const DOGGLE_EPOCH = "2022-12-05";

const HEADER_RE = new RegExp(`^DOGGLE\\s+#(${FORMATTED_INT_SOURCE})\\s*$`, "imu");
const SCORE_RE = /^([0-2])\/2$/;
const ROW_RE = /^([🐶🔻▫])[ \t]*([🐶🔻▫])$/u;
const NOTATION_RE = /^dgm([0-2]):([GRE]{2}(?:\/[GRE]{2}){4})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🐶": "G",
  "🔻": "R",
  "▫": "E",
};

const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🐶",
  R: "🔻",
  E: "▫️",
};

function rowToAscii(line: string): string | null {
  const clean = stripEmojiVariationSelectors(line).trim();
  const match = clean.match(ROW_RE);
  if (!match) return null;
  const a = EMOJI_TO_ASCII[match[1]!];
  const b = EMOJI_TO_ASCII[match[2]!];
  if (!a || !b) return null;
  return `${a}${b}`;
}

function decodeRows(rowsAscii: string[]): string[] {
  return rowsAscii.map((r) => `${ASCII_TO_EMOJI[r[0]!] ?? ""}  ${ASCII_TO_EMOJI[r[1]!] ?? ""}`);
}

function countAttempts(rowsAscii: string[]): number {
  let used = 0;
  for (let i = 0; i < rowsAscii.length; i++) {
    if (rowsAscii[i] !== "EE") used = i + 1;
  }
  return used;
}

export const dogglemixedGame: GameDefinition = {
  slug: "dogglemixed",
  name: "DOGGLE Mixed",
  url: "https://doggle.app/",
  accentColor: "#2C41FF",
  icon: "🐕",
  description: "Guess both breeds of the daily mixed-breed dog from a photo in 5 attempts.",
  direction: "higher_better",
  maxScore: 2,
  epochDate: DOGGLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = parsed.grid
      .map(rowToAscii)
      .filter((r): r is string => r !== null);
    if (rows.length !== 5) return "";
    const count = Math.max(0, Math.min(2, Math.round(parsed.score)));
    return `dgm${count}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(NOTATION_RE);
    if (!match) return null;
    const count = Number.parseInt(match[1]!, 10);
    const rowsAscii = match[2]!.split("/");
    const attempts = countAttempts(rowsAscii);
    return {
      summaryLabel: `${count}/2`,
      grid: decodeRows(rowsAscii),
      metadata: {
        won: count === 2,
        breedsCorrect: count,
        attempts,
      },
    };
  },
  compareScores(a: ComparableScore, b: ComparableScore): number {
    // Primary: higher breedsCorrect (2 > 1 > 0) wins
    if (a.score !== b.score) return b.score - a.score;
    // Tie-breaker: fewer attempts used wins
    const ma = a.notation?.match(NOTATION_RE);
    const mb = b.notation?.match(NOTATION_RE);
    if (ma && mb) {
      const aa = countAttempts(ma[2]!.split("/"));
      const ab = countAttempts(mb[2]!.split("/"));
      if (aa !== ab) return aa - ab;
    }
    return 0;
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim());
    const headerIdx = lines.findIndex((l) => HEADER_RE.test(l));
    if (headerIdx < 0) return null;

    const headerMatch = lines[headerIdx]!.match(HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const afterHeader = lines.slice(headerIdx + 1).filter(Boolean);
    if (afterHeader.length < 6) return null;

    const scoreMatch = afterHeader[0]!.match(SCORE_RE);
    if (!scoreMatch) return null;
    const reportedCount = Number.parseInt(scoreMatch[1]!, 10);

    const rowsAscii: string[] = [];
    for (const line of afterHeader.slice(1)) {
      const row = rowToAscii(line);
      if (row) {
        rowsAscii.push(row);
        if (rowsAscii.length === 5) break;
      } else {
        return null;
      }
    }
    if (rowsAscii.length !== 5) return null;

    const actualCorrect = rowsAscii.join("").split("").filter((ch) => ch === "G").length;
    if (actualCorrect !== reportedCount) return null;

    // Doggle's own gameWon is true only when both breeds (2/2) are solved
    const won = reportedCount === 2;
    const attempts = countAttempts(rowsAscii);
    const canonicalGrid = decodeRows(rowsAscii);
    const base: NotationEncodeInput = {
      gameSlug: "dogglemixed",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(DOGGLE_EPOCH, puzzleNumber),
      score: reportedCount,
      maxScore: 2,
      won,
      summaryLabel: `${reportedCount}/2`,
      grid: canonicalGrid,
      metadata: {
        won,
        breedsCorrect: reportedCount,
        attempts,
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
