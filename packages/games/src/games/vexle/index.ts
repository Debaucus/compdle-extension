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

// vexle.org JS bundle references 2026-12-06
const VEXLE_EPOCH = "2026-12-06";

const HEADER_RE = /^Vexle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*·\s*(.+?)\s+([1-6X])\/6\s*$/im;
const ROW_RE = /^((?:🟩|🟨|⬛){2,10})\s*$/u;
const NOTATION_RE = /^vx([1-6X]):([GYK]{2,10}(?:\/[GYK]{2,10}){0,5})$/;

const EMOJI_TO_ASCII: Record<string, string> = { "🟩": "G", "🟨": "Y", "⬛": "K" };
const ASCII_TO_EMOJI: Record<string, string> = { G: "🟩", Y: "🟨", K: "⬛" };

export const vexleGame: GameDefinition = {
  slug: "vexle",
  name: "Vexle",
  url: "https://vexle.org/",
  accentColor: "#1d4ed8",
  icon: "🚩",
  description:
    "Build and deduce the daily world flag's layout and colors in six tries: or draw it from memory.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: VEXLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = (parsed.grid ?? []).map((line) =>
      [...line].map((c) => EMOJI_TO_ASCII[c] ?? "").join(""),
    );
    if (rows.length === 0 || rows.some((r) => r.length < 2)) return "";
    const tag = parsed.won ? String(Math.max(1, Math.min(6, Math.round(parsed.score)))) : "X";
    return `vx${tag}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const rows = m[2]!.split("/").map((r) => [...r].map((c) => ASCII_TO_EMOJI[c] ?? "").join(""));
    const guesses = won ? Number.parseInt(m[1]!, 10) : 7;
    return {
      summaryLabel: won ? `${guesses}/6` : "X/6",
      grid: rows,
      metadata: { guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const country = hm[2]!.trim();
    const won = hm[3] !== "X";
    const guesses = won ? Number.parseInt(hm[3]!, 10) : 7;

    const rows = text
      .split("\n")
      .map((l) => l.trim())
      .map(stripEmojiVariationSelectors)
      .filter((l) => ROW_RE.test(l));
    if (rows.length === 0 || rows.length > 6) return null;

    const base: NotationEncodeInput = {
      gameSlug: "vexle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(VEXLE_EPOCH, puzzleNumber),
      score: guesses,
      maxScore: 6,
      won,
      summaryLabel: won ? `${guesses}/6` : "X/6",
      grid: rows,
      metadata: { guesses, country: country || undefined },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, puzzleTitle: country || undefined, notation, notationVersion: 1 };
  },
};
