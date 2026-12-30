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

// assets/index-Axm3wi3N.js: epoch 2022-02-02
const MATHLER_EPOCH = "2022-02-02";

const HEADER_RE =
  /^(?:(?:Easy|Hard|Extreme)\s+)?Mathler\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*(?:[—–-]\s*)?(?:([1-6X])\/6|(So\s+close!))(?=\s|$)/im;
const ROW_RE = /^((?:🟩|🟨|⬜){4,10})\s*$/u;
const NOTATION_RE = /^ml([1-6X]):([GYW]{4,10}(?:\/[GYW]{4,10}){0,5})$/;

const EMOJI_TO_ASCII: Record<string, string> = { "🟩": "G", "🟨": "Y", "⬜": "W" };
const ASCII_TO_EMOJI: Record<string, string> = { G: "🟩", Y: "🟨", W: "⬜" };

export const mathlerGame: GameDefinition = {
  slug: "mathler",
  name: "Mathler",
  url: "https://www.mathler.com/",
  accentColor: "#16a34a",
  icon: "➕",
  description:
    "Find the hidden mathematical equation that equals today's target number in six tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: MATHLER_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = (parsed.grid ?? []).map((line) =>
      [...line].map((c) => EMOJI_TO_ASCII[c] ?? "").join(""),
    );
    if (rows.length === 0 || rows.length > 6 || rows.some((r) => r.length < 4)) return "";
    const tag = parsed.won ? String(Math.max(1, Math.min(6, Math.round(parsed.score)))) : "X";
    return `ml${tag}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const guesses = won ? Number.parseInt(m[1]!, 10) : 7;
    const grid = m[2]!.split("/").map((r) =>
      [...r].map((c) => ASCII_TO_EMOJI[c] ?? "").join(""),
    );
    return {
      summaryLabel: won ? `${guesses}/6` : "X/6",
      grid,
      metadata: { guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 0) return null;
    const lostPhrase = Boolean(hm[3]);
    const won = !lostPhrase && hm[2] !== "X";
    const guesses = won ? Number.parseInt(hm[2]!, 10) : 7;

    const grid = text
      .split("\n")
      .map((l) => l.trim().replace(/\uFE0F/g, ""))
      .filter((l) => ROW_RE.test(l));
    if (grid.length === 0 || grid.length > 6) return null;

    const base: NotationEncodeInput = {
      gameSlug: "mathler",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(MATHLER_EPOCH, puzzleNumber),
      score: guesses,
      maxScore: 6,
      won,
      summaryLabel: won ? `${guesses}/6` : "X/6",
      grid,
      metadata: { guesses },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
