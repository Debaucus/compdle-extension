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

// #1 launched on 2024-03-27, so puzzle #0 epoch is 2024-03-26
const HEXCODLE_MINI_EPOCH = "2024-03-26";

const WIN_RE =
  /^I\s+got\s+Hexcodle\s+Mini\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+in\s+(\d{1,2})!\s+Score:\s*(\d{1,3}(?:\.\d+)?)\s*%?/im;
const LOSS_RE =
  /^I\s+didn['’]t\s+get\s+Hexcodle\s+Mini\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*:\(\s*Score:\s*(\d{1,3}(?:\.\d+)?)\s*%?/im;
const NOTATION_RE = /^hm(\d{1,3})([wx])(?::(\d{1,2}))?$/;

export const hexcodleminiGame: GameDefinition = {
  slug: "hexcodlemini",
  name: "Hexcodle Mini",
  url: "https://www.hexcodle.com/mini",
  accentColor: "#6366f1",
  icon: "🧩",
  description:
    "A quick 3-character hex color guessing challenge by the makers of Hexcodle, with directional clues.",
  direction: "higher_better",
  maxScore: 100,
  epochDate: HEXCODLE_MINI_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.round(parsed.score);
    if (!Number.isFinite(score) || score < 0 || score > 100) return "";
    const flag = parsed.won ? "w" : "x";
    const guesses =
      typeof parsed.metadata?.guesses === "number" &&
      Number.isInteger(parsed.metadata.guesses) &&
      parsed.metadata.guesses >= 1 &&
      parsed.metadata.guesses <= 20
        ? `:${parsed.metadata.guesses}`
        : "";
    return `hm${score}${flag}${guesses}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(NOTATION_RE);
    if (!match) return null;
    const score = Number.parseInt(match[1]!, 10);
    const won = match[2] === "w";
    const guesses = match[3] ? Number.parseInt(match[3], 10) : undefined;
    if (!Number.isFinite(score) || score < 0 || score > 100) return null;
    return {
      summaryLabel: won && guesses ? `${score}% (${guesses})` : `${score}%`,
      grid: [
        won && guesses
          ? `Score: ${score}% in ${guesses} ${guesses === 1 ? "guess" : "guesses"}`
          : `Score: ${score}%`,
      ],
      metadata: {
        score,
        won,
        ...(guesses !== undefined ? { guesses } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!text) return null;

    const winMatch = text.match(WIN_RE);
    if (winMatch) {
      const puzzleNumber = parseFormattedInt(winMatch[1]!);
      const guesses = Number.parseInt(winMatch[2]!, 10);
      const score = Math.round(Number.parseFloat(winMatch[3]!));
      if (
        !Number.isFinite(puzzleNumber) ||
        puzzleNumber <= 0 ||
        !Number.isFinite(guesses) ||
        guesses < 1 ||
        guesses > 20 ||
        !Number.isFinite(score) ||
        score < 0 ||
        score > 100
      ) {
        return null;
      }
      const puzzleDate = getPuzzleDateFromEpoch(HEXCODLE_MINI_EPOCH, puzzleNumber);
      const base: NotationEncodeInput = {
        gameSlug: "hexcodlemini",
        puzzleNumber,
        puzzleDate,
        score,
        maxScore: 100,
        won: true,
        summaryLabel: `${score}% (${guesses})`,
        grid: [`Score: ${score}% in ${guesses} ${guesses === 1 ? "guess" : "guesses"}`],
        metadata: { score, won: true, guesses },
      };
      const notation = this.encodeNotation(base);
      if (!NOTATION_RE.test(notation)) return null;
      return { ...base, notation, notationVersion: 1 };
    }

    const lossMatch = text.match(LOSS_RE);
    if (lossMatch) {
      const puzzleNumber = parseFormattedInt(lossMatch[1]!);
      const score = Math.round(Number.parseFloat(lossMatch[2]!));
      if (
        !Number.isFinite(puzzleNumber) ||
        puzzleNumber <= 0 ||
        !Number.isFinite(score) ||
        score < 0 ||
        score > 100
      ) {
        return null;
      }
      const puzzleDate = getPuzzleDateFromEpoch(HEXCODLE_MINI_EPOCH, puzzleNumber);
      const base: NotationEncodeInput = {
        gameSlug: "hexcodlemini",
        puzzleNumber,
        puzzleDate,
        score,
        maxScore: 100,
        won: false,
        summaryLabel: `${score}%`,
        grid: [`Score: ${score}%`],
        metadata: { score, won: false },
      };
      const notation = this.encodeNotation(base);
      if (!NOTATION_RE.test(notation)) return null;
      return { ...base, notation, notationVersion: 1 };
    }

    return null;
  },
};
