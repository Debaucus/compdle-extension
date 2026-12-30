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

// johalloran.dev/lawndle bundle: xh = "2026-08-04" (#1), O3 = 4 (04:00 UTC reset)
const EPOCH = "2026-08-03";

const HEADER_RE = /^Lawndle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const STEPS_RE =
  /^🚜\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+steps?(?:\s*·\s*(?:(⭐\s*Perfect\s+route!)|🏁\s*(\d+)\s+off\s+the\s+best\s+route))?\s*$/imu;
const NOTATION_RE = /^lwn(\d+)(p|:\+(\d+))?$/;

export const lawndleGame: GameDefinition = {
  slug: "lawndle",
  name: "Lawndle",
  url: "https://johalloran.dev/lawndle/",
  accentColor: "#16a34a",
  icon: "🚜",
  description:
    "Mow the daily lawn puzzle in as few steps as possible without leaving clippings behind.",
  direction: "lower_better",
  maxScore: 50,
  epochDate: EPOCH,
  resetUtcHour: 4,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const steps = Math.round(parsed.score);
    if (!Number.isFinite(steps) || steps < 0) return "";
    if (parsed.metadata?.perfect === true) return `lwn${steps}p`;
    const offBest = Number(parsed.metadata?.offBest);
    if (Number.isFinite(offBest) && offBest > 0) return `lwn${steps}:+${Math.round(offBest)}`;
    return `lwn${steps}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const steps = Number.parseInt(m[1]!, 10);
    const perfect = m[2] === "p";
    const offBest = m[3] ? Number.parseInt(m[3], 10) : 0;
    const suffix = perfect
      ? " · ⭐ Perfect route!"
      : offBest > 0
        ? ` · 🏁 ${offBest} off the best route`
        : "";
    return {
      summaryLabel: `${steps} ${steps === 1 ? "step" : "steps"}`,
      grid: [`🚜 ${steps} ${steps === 1 ? "step" : "steps"}${suffix}`],
      metadata: {
        won: true,
        steps,
        perfect,
        ...(offBest > 0 ? { offBest } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(STEPS_RE);
    if (!hm || !sm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    const steps = parseFormattedInt(sm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    if (!Number.isFinite(steps) || steps < 0) return null;

    const perfect = Boolean(sm[2]);
    const offBest = sm[3] ? Number.parseInt(sm[3], 10) : 0;
    const suffix = perfect
      ? " · ⭐ Perfect route!"
      : offBest > 0
        ? ` · 🏁 ${offBest} off the best route`
        : "";

    const base: NotationEncodeInput = {
      gameSlug: "lawndle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score: steps,
      maxScore: 50,
      won: true,
      summaryLabel: `${steps} ${steps === 1 ? "step" : "steps"}`,
      grid: [`🚜 ${steps} ${steps === 1 ? "step" : "steps"}${suffix}`],
      metadata: {
        won: true,
        steps,
        perfect,
        ...(offBest > 0 ? { offBest } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
