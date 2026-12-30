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

const PARLORBOX_EPOCH = "2026-01-01";

const HEADER_RE = /^Parlor\s+Box\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const ROW_RE = /^((?:🟩|🟨|🟥)+)\s*$/mu;
const NOTATION_RE = /^pb(\d{1,2}):([GYR]+)$/;

const EMOJI_TO_ASCII: Record<string, string> = { "🟩": "G", "🟨": "Y", "🟥": "R" };
const ASCII_TO_EMOJI: Record<string, string> = { G: "🟩", Y: "🟨", R: "🟥" };

export const parlorboxGame: GameDefinition = {
  slug: "parlorbox",
  name: "Parlor Box",
  url: "https://parlorbox.com/",
  accentColor: "#6366f1",
  icon: "🎁",
  description:
    "Solve a daily suite of bite-sized logic and lateral-thinking rounds inside Parlor Box.",
  direction: "higher_better",
  maxScore: 5,
  epochDate: PARLORBOX_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = [...(parsed.grid[0] ?? "")].map((c) => EMOJI_TO_ASCII[c] ?? "").join("");
    if (!ascii) return "";
    const greens = [...ascii].filter((c) => c === "G").length;
    return `pb${greens}:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const greens = Number.parseInt(m[1]!, 10);
    const ascii = m[2]!;
    const emoji = [...ascii].map((c) => ASCII_TO_EMOJI[c] ?? "").join("");
    return {
      summaryLabel: `${greens}/${ascii.length}`,
      grid: [emoji],
      metadata: { greens, total: ascii.length },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = text.match(ROW_RE);
    if (!hm || !rm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const row = rm[1]!;
    const ascii = [...row].map((c) => EMOJI_TO_ASCII[c] ?? "").join("");
    if (!ascii) return null;
    const greens = [...ascii].filter((c) => c === "G").length;

    const base: NotationEncodeInput = {
      gameSlug: "parlorbox",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(PARLORBOX_EPOCH, puzzleNumber),
      score: greens,
      maxScore: ascii.length,
      won: greens === ascii.length,
      summaryLabel: `${greens}/${ascii.length}`,
      grid: [row],
      metadata: { greens, total: ascii.length },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
