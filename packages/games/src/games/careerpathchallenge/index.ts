import {
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseFormattedInt,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// startDate = 2024-07-08 (#1) -> epoch (#0) is 2024-07-07
const EPOCH = "2024-07-07";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(
  `^Career\\s+Path\\s+Challenge\\s+#?(${NUM})\\s+([1-9]\\d*|X)\\/(\\d+)(\\*)?\\s*$`,
  "iu",
);
const DOTS_RE = /^[🟢🔴]+$/u;
const NOTATION_RE = /^cpc(\d+|X)\/(\d+)(\*?):([GR]+)$/;

export const careerpathchallengeGame: GameDefinition = {
  slug: "careerpathchallenge",
  name: "Career Path Challenge",
  url: "https://playfootball.games/career-path-challenge/",
  accentColor: "#10b981",
  icon: "🛤️",
  description:
    "Identify the mystery footballer by revealing clubs along their career path one by one.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const maxScore = Math.max(1, Math.round(parsed.maxScore || 6));
    const hard = parsed.metadata?.hardMode === true ? "*" : "";
    const out = parsed.won ? String(Math.round(parsed.score)) : "X";
    const dots = [...stripEmojiVariationSelectors(parsed.grid[0] ?? "")]
      .map((ch) => (ch === "🟢" ? "G" : ch === "🔴" ? "R" : ""))
      .join("");
    if (!dots) return "";
    return `cpc${out}/${maxScore}${hard}:${dots}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const hardMode = m[3] === "*";
    const row = [...m[4]!].map((ch) => (ch === "G" ? "🟢" : "🔴")).join("");
    return {
      summaryLabel: `${m[1]}/${m[2]}${hardMode ? "*" : ""}`,
      grid: [row],
      metadata: { hardMode },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const rawAttempts = hm[2]!.toUpperCase();
    const maxScore = Number.parseInt(hm[3]!, 10);
    const hardMode = hm[4] === "*";
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1 || maxScore < 1) return null;

    const dotLine = lines
      .slice(1)
      .map(stripEmojiVariationSelectors)
      .find((l) => DOTS_RE.test(l));
    if (!dotLine) return null;

    const won = rawAttempts !== "X";
    const score = won ? Number.parseInt(rawAttempts, 10) : maxScore + 1;
    const base: NotationEncodeInput = {
      gameSlug: "careerpathchallenge",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore,
      won,
      summaryLabel: `${rawAttempts}/${maxScore}${hardMode ? "*" : ""}`,
      grid: [dotLine],
      metadata: { hardMode },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
