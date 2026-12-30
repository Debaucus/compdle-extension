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

// Verified against live mirrormirrorgame.com bundle:
// m = { year: 2026, month: 10, day: 11 } (#1) -> epoch (#0) is 2026-10-10
const MIRRORMIRROR_EPOCH = "2026-10-10";

const HEADER_RE = /^🪞?\s*MIRROR\s+MIRROR\s*🪞?\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const SCORE_RE = /^Score:\s*(\d{1,3}(?:\.\d)?)%\s*$/im;
const NOTATION_RE = /^mrm(\d{1,4})$/;

export const mirrormirrorGame: GameDefinition = {
  slug: "mirrormirror",
  name: "Mirror Mirror",
  url: "https://mirrormirrorgame.com/",
  accentColor: "#8b5cf6",
  icon: "🪞",
  description:
    "Draw the missing mirror reflection of a daily shape and score as close to 100% accuracy as possible.",
  direction: "higher_better",
  maxScore: 100,
  epochDate: MIRRORMIRROR_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const tenths = Math.max(0, Math.min(1000, Math.round(parsed.score * 10)));
    return `mrm${tenths}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const tenths = Number.parseInt(m[1]!, 10);
    if (tenths < 0 || tenths > 1000) return null;
    const pct = (tenths / 10).toFixed(1);
    return {
      summaryLabel: `${pct}%`,
      grid: [],
      metadata: { accuracy: tenths / 10 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(SCORE_RE);
    if (!hm || !sm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const accuracy = Number.parseFloat(sm[1]!);
    if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) return null;

    const score = Math.round(accuracy * 10) / 10;
    const base: NotationEncodeInput = {
      gameSlug: "mirrormirror",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(MIRRORMIRROR_EPOCH, puzzleNumber),
      score,
      maxScore: 100,
      won: true,
      summaryLabel: `${score.toFixed(1)}%`,
      grid: [],
      metadata: { accuracy: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
