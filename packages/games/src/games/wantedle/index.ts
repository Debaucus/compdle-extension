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

// #1 launched on 2025-09-02, so puzzle #0 epoch is 2025-09-01
const WANTEDLE_EPOCH = "2025-09-01";

const WANTEDLE_HEADER_RE = /^WANTEDLE\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*[-–—]\s*([A-Za-z]+)\b/im;
const WANTEDLE_TIME_RE = /^[^\n]*?\b(\d{1,4}(?:\.\d{1,2})?)s\b/im;
const WANTEDLE_NOTATION_RE = /^wd(\d{1,5})(?::([emhxi]))?$/;

const DIFF_TO_CODE: Record<string, string> = {
  easy: "e",
  medium: "m",
  hard: "h",
  extreme: "x",
  impossible: "i",
};

const CODE_TO_DIFF: Record<string, string> = {
  e: "Easy",
  m: "Medium",
  h: "Hard",
  x: "Extreme",
  i: "Impossible",
};

export const wantedleGame: GameDefinition = {
  slug: "wantedle",
  name: "Wantedle",
  url: "https://wantedle.com/",
  accentColor: "#ef4444",
  icon: "🕵️",
  description:
    "Spot the wanted emoji hiding in a moving crowd as fast as you can.",
  direction: "lower_better",
  maxScore: 120,
  epochDate: WANTEDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const tenths = Math.round(parsed.score * 10);
    if (!Number.isFinite(tenths) || tenths < 1 || tenths > 99999) return "";
    const diffCode =
      typeof parsed.metadata?.diffCode === "string"
        ? parsed.metadata.diffCode
        : "";
    return diffCode && CODE_TO_DIFF[diffCode]
      ? `wd${tenths}:${diffCode}`
      : `wd${tenths}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(WANTEDLE_NOTATION_RE);
    if (!match) return null;
    const tenths = Number.parseInt(match[1]!, 10);
    if (!Number.isFinite(tenths) || tenths < 1 || tenths > 99999) return null;
    const seconds = Number((tenths / 10).toFixed(1));
    const diffCode = match[2] ?? "";
    const difficulty = CODE_TO_DIFF[diffCode] ?? "";
    return {
      summaryLabel: `${seconds.toFixed(1)}s`,
      grid: [difficulty ? `${difficulty} · ${seconds.toFixed(1)}s` : `${seconds.toFixed(1)}s`],
      metadata: {
        seconds,
        ...(diffCode ? { diffCode, difficulty } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const headerMatch = text.match(WANTEDLE_HEADER_RE);
    if (!headerMatch) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const diffRaw = headerMatch[2]!.toLowerCase();
    const diffCode = DIFF_TO_CODE[diffRaw] ?? "";
    const difficulty = CODE_TO_DIFF[diffCode] ?? "";

    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const timeLine = lines.slice(1).find((l) => WANTEDLE_TIME_RE.test(l));
    if (!timeLine) return null;
    const timeMatch = timeLine.match(WANTEDLE_TIME_RE);
    if (!timeMatch) return null;

    const seconds = Number(Number.parseFloat(timeMatch[1]!).toFixed(1));
    if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 9999) return null;

    const puzzleDate = getPuzzleDateFromEpoch(WANTEDLE_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "wantedle",
      puzzleNumber,
      puzzleDate,
      score: seconds,
      maxScore: 120,
      won: true,
      summaryLabel: `${seconds.toFixed(1)}s`,
      grid: [difficulty ? `${difficulty} · ${seconds.toFixed(1)}s` : `${seconds.toFixed(1)}s`],
      metadata: {
        seconds,
        ...(diffCode ? { diffCode, difficulty } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!WANTEDLE_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
