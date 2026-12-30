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

// #1 launched on 2024-12-26, so puzzle #0 epoch is 2024-12-25
const RONIN_EPOCH = "2024-12-25";

const RONIN_HEADER_RE = /\bI\s+completed\s+#Ronin\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/i;
const RONIN_NOTATION_RE = /^rn1$/;

export const roninGame: GameDefinition = {
  slug: "ronin",
  name: "Ronin",
  url: "https://www.andrewt.net/puzzles/ronin/",
  accentColor: "#b45309",
  icon: "⚔️",
  description:
    "Clear today's daily chess-inspired tactical grid puzzle using constrained piece movements.",
  direction: "win_loss",
  maxScore: 1,
  epochDate: RONIN_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    return parsed.won ? "rn1" : "";
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1 || !RONIN_NOTATION_RE.test(notation)) return null;
    return {
      summaryLabel: "Completed",
      grid: ["⚔️ Completed"],
      metadata: { won: true },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const match = text.match(RONIN_HEADER_RE);
    if (!match) return null;
    const puzzleNumber = parseFormattedInt(match[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const puzzleDate = getPuzzleDateFromEpoch(RONIN_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "ronin",
      puzzleNumber,
      puzzleDate,
      score: 1,
      maxScore: 1,
      won: true,
      summaryLabel: "Completed",
      grid: ["⚔️ Completed"],
      metadata: { won: true },
    };
    return {
      ...base,
      notation: "rn1",
      notationVersion: 1,
    };
  },
};
