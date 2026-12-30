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

// giffle.com/friends/2026-12-23.json: number "1282" -> #1 = 2023-06-21, epoch #0 = 2023-06-20
const GIFFLE_FRIENDS_EPOCH = "2023-06-20";

const HEADER_RE = /^#gifflefriends\s*#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*(?:☕\s*)?([1-6X])\/6\s*$/im;
const ROW_RE = /^((?:🟥|🟨|🟩|⬛){6})\s*$/u;
const NOTATION_RE = /^gf([1-6X])\/6:([RYGB]{6})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟥": "R",
  "🟨": "Y",
  "🟩": "G",
  "⬛": "B",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  R: "🟥",
  Y: "🟨",
  G: "🟩",
  B: "⬛",
};

export const gifflefriendsGame: GameDefinition = {
  slug: "gifflefriends",
  name: "Giffle - Friends",
  url: "https://giffle.com/friends/",
  accentColor: "#7c3aed",
  icon: "☕",
  description:
    "Guess the daily Friends episode from looping GIF clips in six tries or fewer.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: GIFFLE_FRIENDS_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const raw = (parsed.grid[0] ?? "").trim();
    const ascii = [...raw].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    return `gf${tag}/6:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${m[1]}/6`,
      grid: [emoji],
      metadata: { won, guesses: won ? Number.parseInt(m[1]!, 10) : 7 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim().replace(/\uFE0F/g, "")).filter(Boolean);
    const hIdx = lines.findIndex((l) => HEADER_RE.test(l));
    if (hIdx === -1) return null;
    const hm = lines[hIdx]!.match(HEADER_RE)!;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const rm = lines.slice(hIdx + 1).find((l) => ROW_RE.test(l));
    if (!rm) return null;
    const won = hm[2]!.toUpperCase() !== "X";
    const score = won ? Number.parseInt(hm[2]!, 10) : 7;
    const summaryLabel = won ? `${score}/6` : "X/6";

    const base: NotationEncodeInput = {
      gameSlug: "gifflefriends",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(GIFFLE_FRIENDS_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel,
      grid: [rm],
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
