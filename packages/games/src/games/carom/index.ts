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

// nerdcube.games/carom bundle: l = "2026-02-01" (#1), epoch #0 = 2026-01-31
const EPOCH = "2026-01-31";

const HEADER_RE = /^Carom\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const MOVES_RE = /^((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+moves?(?:\s*(🏆|✅|💀))?\s*$/imu;
const NOTATION_RE = /^crm(\d+)([owc]?)$/;

export const caromGame: GameDefinition = {
  slug: "carom",
  name: "Carom",
  url: "https://www.nerdcube.games/carom",
  accentColor: "#f97316",
  icon: "🎯",
  description:
    "Slide pieces across the daily grid to reach the goal in as few moves as possible.",
  direction: "lower_better",
  maxScore: 50,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const moves = Math.round(parsed.score);
    if (!Number.isFinite(moves) || moves < 1) return "";
    const tag =
      parsed.metadata?.badge === "skull"
        ? "c"
        : parsed.metadata?.optimal === true
          ? "o"
          : parsed.metadata?.badge === "check"
            ? "w"
            : "";
    return `crm${moves}${tag}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const moves = Number.parseInt(m[1]!, 10);
    const badge = m[2] === "o" ? " 🏆" : m[2] === "c" ? " 💀" : m[2] === "w" ? " ✅" : "";
    return {
      summaryLabel: `${moves} ${moves === 1 ? "move" : "moves"}`,
      grid: [`${moves} ${moves === 1 ? "move" : "moves"}${badge}`],
      metadata: {
        won: true,
        moves,
        optimal: m[2] === "o",
        ...(m[2] === "o"
          ? { badge: "trophy" }
          : m[2] === "c"
            ? { badge: "skull" }
            : m[2] === "w"
              ? { badge: "check" }
              : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const mm = text.match(MOVES_RE);
    if (!hm || !mm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    const moves = parseFormattedInt(mm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    if (!Number.isFinite(moves) || moves < 1) return null;

    const badgeChar = mm[2] ?? "";
    const badge =
      badgeChar === "🏆"
        ? "trophy"
        : badgeChar === "💀"
          ? "skull"
          : badgeChar === "✅"
            ? "check"
            : undefined;
    const optimal = badge === "trophy";

    const base: NotationEncodeInput = {
      gameSlug: "carom",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score: moves,
      maxScore: 50,
      won: true,
      summaryLabel: `${moves} ${moves === 1 ? "move" : "moves"}`,
      grid: [`${moves} ${moves === 1 ? "move" : "moves"}${badgeChar ? ` ${badgeChar}` : ""}`],
      metadata: { won: true, moves, optimal, ...(badge ? { badge } : {}) },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
