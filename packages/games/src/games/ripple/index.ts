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

// assets/index-DxkNlSeo.js: zI = "2025-12-30" => puzzle #0 epoch is 2025-12-29
const RIPPLE_EPOCH = "2025-12-29";

const HEADER_RE = /^Ripple\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s+\(Archive\))?\s+🌊\s*$/imu;
const EVENT_RE = /^Event\s+\d+:\s*(✅|❌|🟡\s*\(hint\))\s*$/iu;
const SCORE_RE = /^Score:\s*(\d{1,3})\s+points(\s*💡)?(?=\s|$)/imu;
const NOTATION_RE = /^rp(\d{1,3}):([CYX]{1,6})$/;

function formatEventLines(codes: string): string[] {
  return [...codes].map((c, idx) => {
    const label = c === "C" ? "✅" : c === "Y" ? "🟡 (hint)" : "❌";
    return `Event ${idx + 1}: ${label}`;
  });
}

export const rippleGame: GameDefinition = {
  slug: "ripple",
  name: "Ripple",
  url: "https://ripplegame.app/",
  accentColor: "#0284c7",
  icon: "🌊",
  description:
    "Trace a daily chain of three connected historical events and score up to 300 points.",
  direction: "higher_better",
  maxScore: 300,
  epochDate: RIPPLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const codes = (parsed.grid ?? [])
      .map((line) => {
        if (line.includes("🟡")) return "Y";
        if (line.includes("✅")) return "C";
        if (line.includes("❌")) return "X";
        return "";
      })
      .join("");
    if (!codes) return "";
    const pts = Math.max(0, Math.min(300, Math.round(parsed.score)));
    return `rp${pts}:${codes}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const codes = m[2]!;
    const hintUsed = codes.includes("Y");
    return {
      summaryLabel: `${score}/300`,
      grid: formatEventLines(codes),
      metadata: { score, hintUsed },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(SCORE_RE);
    if (!hm || !sm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const score = Number.parseInt(sm[1]!, 10);
    if (!Number.isFinite(score) || score < 0 || score > 300) return null;

    const events = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => EVENT_RE.test(l));
    if (events.length === 0) return null;

    const hintUsed = Boolean(sm[2]) || events.some((e) => e.includes("🟡"));
    const grid = events.map((e, i) => {
      const symbol = e.includes("🟡") ? "🟡 (hint)" : e.includes("✅") ? "✅" : "❌";
      return `Event ${i + 1}: ${symbol}`;
    });

    const base: NotationEncodeInput = {
      gameSlug: "ripple",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(RIPPLE_EPOCH, puzzleNumber),
      score,
      maxScore: 300,
      won: true,
      summaryLabel: `${score}/300`,
      grid,
      metadata: { score, hintUsed },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
