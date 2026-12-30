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

// player.3c18f08d.js: launchDate: "2025-04-26" (#1), so epoch #0 is 2025-04-25
const OPHEX_EPOCH = "2025-04-25";

const OPHEX_HEADER_RE =
  /^I\s+completed\s+#Ophex\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s+with\s+(no\s+undos|(\d+)\s+undos?))?(?=\s|$)/im;
const OPHEX_NOTATION_RE = /^ox1(?::u(\d+))?$/;

function summarize(undos: number | null): string {
  if (undos === null) return "Completed";
  if (undos === 0) return "Completed (0 undos)";
  return undos === 1 ? "Completed (1 undo)" : `Completed (${undos} undos)`;
}

export const ophexGame: GameDefinition = {
  slug: "ophex",
  name: "Ophex",
  url: "https://www.andrewt.net/puzzles/ophex/",
  accentColor: "#0f766e",
  icon: "⬡",
  description:
    "Combine numbers and fractions with arithmetic operators on a hexagonal grid to reach the daily target.",
  direction: "win_loss",
  maxScore: 1,
  epochDate: OPHEX_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    if (!parsed.won) return "";
    const undos = parsed.metadata?.undos;
    if (typeof undos === "number" && Number.isInteger(undos) && undos >= 0) {
      return `ox1:u${undos}`;
    }
    return "ox1";
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(OPHEX_NOTATION_RE);
    if (!match) return null;
    const undos = match[1] !== undefined ? Number.parseInt(match[1], 10) : null;
    const summaryLabel = summarize(undos);
    return {
      summaryLabel,
      grid: [`⬡ ${summaryLabel}`],
      metadata: undos === null ? { won: true } : { won: true, undos },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const match = text.match(OPHEX_HEADER_RE);
    if (!match) return null;
    const puzzleNumber = parseFormattedInt(match[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    let undos: number | null = null;
    if (match[2]) {
      undos = /^no\s+undos$/i.test(match[2]) ? 0 : Number.parseInt(match[3]!, 10);
      if (!Number.isFinite(undos) || undos < 0) undos = null;
    }

    const summaryLabel = summarize(undos);
    const base: NotationEncodeInput = {
      gameSlug: "ophex",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(OPHEX_EPOCH, puzzleNumber),
      score: 1,
      maxScore: 1,
      won: true,
      summaryLabel,
      grid: [`⬡ ${summaryLabel}`],
      metadata: undos === null ? { won: true } : { won: true, undos },
    };
    const notation = this.encodeNotation(base);
    if (!OPHEX_NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
