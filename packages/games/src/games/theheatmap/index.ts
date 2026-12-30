import {
  getPuzzleDateFromEpoch,
  normalizeFormattedDecimalString,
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

// startDate = 2026-06-18 (#1) -> epoch (#0) is 2026-06-17
const EPOCH = "2026-06-17";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(`^#?TheHeatmap\\s+#?(${NUM})\\b`, "iu");
const SCORE_RE = new RegExp(`^Score:\\s*(${NUM})\\s*$`, "im");
const GUESSES_RE = /^Guesses:\s*(\d+)\s*$/im;
const BEST_RE = new RegExp(`^Best\\s+Move:\\s*(${NUM})\\s*$`, "im");
const DENSITY_RE = /^Heat\s+Density:\s*([\d,. '’]+)\s*[x×]$/im;
const NOTATION_RE = /^thm(\d+)g(\d+)b(\d+)d(\d+(?:\.\d+)?)(?::([WYORNK]+(?:\/[WYORNK]+)*))?$/;

const TO_ASCII: Record<string, string> = {
  "⬜": "W", "🟨": "Y", "🟧": "O", "🟥": "R", "🟫": "N", "⬛": "K",
};
const FROM_ASCII: Record<string, string> = {
  W: "⬜", Y: "🟨", O: "🟧", R: "🟥", N: "🟫", K: "⬛",
};

export const theheatmapGame: GameDefinition = {
  slug: "theheatmap",
  name: "The Heatmap",
  url: "https://playfootball.games/the-heatmap/",
  accentColor: "#dc2626",
  icon: "🟥",
  description:
    "Name footballers matching overlapping grid cells to build the highest heat score.",
  direction: "higher_better",
  maxScore: 1000,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.max(0, Math.round(parsed.score));
    const guesses = Math.max(0, Math.round(Number(parsed.metadata?.guesses ?? 0)));
    const bestMove = Math.max(0, Math.round(Number(parsed.metadata?.bestMove ?? 0)));
    const density = String(parsed.metadata?.heatDensity ?? "0");
    const rows = (parsed.grid ?? [])
      .map((l) => stripEmojiVariationSelectors(l))
      .filter((l) => /^[⬜🟨🟧🟥🟫⬛]+$/u.test(l))
      .map((l) => [...l].map((ch) => TO_ASCII[ch] ?? "W").join(""));
    const gridSuffix = rows.length > 0 ? `:${rows.join("/")}` : "";
    return `thm${score}g${guesses}b${bestMove}d${density}${gridSuffix}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const guesses = Number.parseInt(m[2]!, 10);
    const bestMove = Number.parseInt(m[3]!, 10);
    const heatDensity = m[4]!;
    const emojiRows = m[5]
      ? m[5].split("/").map((r) => [...r].map((ch) => FROM_ASCII[ch] ?? "⬜").join(""))
      : [];
    return {
      summaryLabel: `${score} pts`,
      grid: [
        ...emojiRows,
        `Score: ${score}`,
        `Guesses: ${guesses}`,
        `Best Move: ${bestMove}`,
        `Heat Density: ${heatDensity}x`,
      ],
      metadata: { score, guesses, bestMove, heatDensity },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const sm = text.match(SCORE_RE);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1 || !sm) return null;

    const score = parseFormattedInt(sm[1]!);
    const gm = text.match(GUESSES_RE);
    const bm = text.match(BEST_RE);
    const dm = text.match(DENSITY_RE);
    const guesses = gm ? Number.parseInt(gm[1]!, 10) : 0;
    const bestMove = bm ? parseFormattedInt(bm[1]!) : 0;
    const heatDensity = dm ? normalizeFormattedDecimalString(dm[1]!) : "0";
    if (!/^\d+(?:\.\d+)?$/.test(heatDensity)) return null;

    const emojiRows = lines
      .slice(1)
      .map(stripEmojiVariationSelectors)
      .filter((l) => /^[⬜🟨🟧🟥🟫⬛]+$/u.test(l));

    const base: NotationEncodeInput = {
      gameSlug: "theheatmap",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: Math.max(1000, score),
      won: score > 0,
      summaryLabel: `${score} pts`,
      grid: [
        ...emojiRows,
        `Score: ${score}`,
        `Guesses: ${guesses}`,
        `Best Move: ${bestMove}`,
        `Heat Density: ${heatDensity}x`,
      ],
      metadata: { score, guesses, bestMove, heatDensity },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
