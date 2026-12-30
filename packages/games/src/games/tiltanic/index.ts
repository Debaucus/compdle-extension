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

// Course #1 launched on 2026-09-30, so puzzle #0 epoch is 2026-09-29
const TILTANIC_EPOCH = "2026-09-29";

const TILTANIC_HEADER_RE =
  /\bI\s+passed\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+gates?\s+on\s+Tiltanic\s+course\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\./i;
const TILTANIC_NOTATION_RE = /^tl(\d{1,5})$/;

export const tiltanicGame: GameDefinition = {
  slug: "tiltanic",
  name: "Tiltanic",
  url: "https://tiltanic.com/",
  accentColor: "#1ba3c6",
  icon: "🚢",
  description:
    "Tilt your phone or steer your mouse to ride sloshing waves through today's gate course.",
  direction: "higher_better",
  maxScore: 200,
  epochDate: TILTANIC_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const gates = Math.round(parsed.score);
    if (!Number.isFinite(gates) || gates < 0 || gates > 99999) return "";
    return `tl${gates}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(TILTANIC_NOTATION_RE);
    if (!match) return null;
    const gates = Number.parseInt(match[1]!, 10);
    if (!Number.isFinite(gates) || gates < 0 || gates > 99999) return null;
    return {
      summaryLabel: gates === 1 ? "1 gate" : `${gates} gates`,
      grid: [`🚢 ${gates} ${gates === 1 ? "gate" : "gates"}`],
      metadata: { gates },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const match = text.match(TILTANIC_HEADER_RE);
    if (!match) return null;
    const gates = parseFormattedInt(match[1]!);
    const puzzleNumber = parseFormattedInt(match[2]!);
    if (
      !Number.isFinite(gates) ||
      gates < 0 ||
      gates > 99999 ||
      !Number.isFinite(puzzleNumber) ||
      puzzleNumber <= 0
    ) {
      return null;
    }

    const puzzleDate = getPuzzleDateFromEpoch(TILTANIC_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "tiltanic",
      puzzleNumber,
      puzzleDate,
      score: gates,
      maxScore: 200,
      won: gates > 0,
      summaryLabel: gates === 1 ? "1 gate" : `${gates} gates`,
      grid: [`🚢 ${gates} ${gates === 1 ? "gate" : "gates"}`],
      metadata: { gates },
    };
    const notation = this.encodeNotation(base);
    if (!TILTANIC_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
