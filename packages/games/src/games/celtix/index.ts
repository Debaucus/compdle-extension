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

// andrewt.net/puzzles/celtix: S = D("2024-06-09"), L = floor((now - S)/864e5 + 1) -> #1 = 2024-06-09
const EPOCH = "2024-06-08";

const HEADER_RE =
  /^I\s+completed\s+#Celtix\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+using\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+walls?\.\s*$/im;
const NOTATION_RE = /^clx(\d+)$/;

export const celtixGame: GameDefinition = {
  slug: "celtix",
  name: "Celtix",
  url: "https://www.andrewt.net/puzzles/celtix/",
  accentColor: "#0f766e",
  icon: "🪢",
  description:
    "Place walls at crossings to turn a daily Celtic knot into closed ribbons with as few walls as possible.",
  direction: "lower_better",
  maxScore: 50,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const walls = Math.round(parsed.score);
    if (!Number.isFinite(walls) || walls < 0) return "";
    return `clx${walls}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const walls = Number.parseInt(m[1]!, 10);
    return {
      summaryLabel: `${walls} ${walls === 1 ? "wall" : "walls"}`,
      grid: [`🪢 ${walls} ${walls === 1 ? "wall" : "walls"}`],
      metadata: { won: true, walls },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    const walls = parseFormattedInt(hm[2]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    if (!Number.isFinite(walls) || walls < 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "celtix",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score: walls,
      maxScore: 50,
      won: true,
      summaryLabel: `${walls} ${walls === 1 ? "wall" : "walls"}`,
      grid: [`🪢 ${walls} ${walls === 1 ? "wall" : "walls"}`],
      metadata: { won: true, walls },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
