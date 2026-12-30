import { normalizeShareText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const MARKER_RE = /🟩\s*Fact\s+or\s+Fiction\?\s*🟪/u;
const RESULT_RE =
  /I\s+got\s+it\s+(?:✅\s*right|❌\s*wrong)\s+on\s+(?:https?:\/\/)?(?:www\.)?dailyfactorfiction\.com\/question\/[^\s]*?(\d{4}-\d{2}-\d{2})/iu;
const RIGHT_RE = /I\s+got\s+it\s+✅\s*right/iu;
const NOTATION_RE = /^dff([01])$/;

export const dailyfactorfictionGame: GameDefinition = {
  slug: "dailyfactorfiction",
  name: "Daily Fact or Fiction",
  url: "https://dailyfactorfiction.com/",
  accentColor: "#16a34a",
  icon: "🟩",
  description:
    "Decide whether a single daily trivia claim is fact or fiction.",
  direction: "higher_better",
  maxScore: 1,
  epochDate: "2023-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    return parsed.won || parsed.score >= 1 ? "dff1" : "dff0";
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] === "1";
    return {
      summaryLabel: won ? "Correct" : "Wrong",
      grid: [won ? "✅" : "❌"],
      metadata: { won },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!MARKER_RE.test(text)) return null;
    const rm = text.match(RESULT_RE);
    if (!rm) return null;

    const puzzleDate = rm[1]!;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const won = RIGHT_RE.test(text);

    const base: NotationEncodeInput = {
      gameSlug: "dailyfactorfiction",
      puzzleNumber,
      puzzleDate,
      score: won ? 1 : 0,
      maxScore: 1,
      won,
      summaryLabel: won ? "Correct" : "Wrong",
      grid: [won ? "✅" : "❌"],
      metadata: { won },
    };
    const notation = this.encodeNotation(base);
    return { ...base, notation, notationVersion: 1 };
  },
};
