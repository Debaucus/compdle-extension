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

// startDate = 2025-12-19 (#1) -> epoch (#0) is 2025-12-18
const EPOCH = "2025-12-18";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(`^#?FANFAVOURITES\\s+#?(${NUM})\\s+(${NUM})\\b`, "iu");
const NOTATION_RE = /^ffv(\d{1,4})$/;

export const fanfavouritesGame: GameDefinition = {
  slug: "fanfavourites",
  name: "Fan Favourites",
  url: "https://playfootball.games/fan-favourites/",
  accentColor: "#ec4899",
  icon: "🏟️",
  description:
    "Fill the stadium by guessing the most popular answers to the daily football fan survey.",
  direction: "higher_better",
  maxScore: 100,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    return `ffv${Math.max(0, Math.round(parsed.score))}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    return {
      summaryLabel: `${score} pts`,
      grid: [],
      metadata: { score },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const score = parseFormattedInt(hm[2]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1 || !Number.isFinite(score) || score < 0) {
      return null;
    }

    const base: NotationEncodeInput = {
      gameSlug: "fanfavourites",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: Math.max(100, score),
      won: score > 0,
      summaryLabel: `${score} pts`,
      grid: [],
      metadata: { score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
