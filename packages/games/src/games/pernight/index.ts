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

// Launched mid-August 2026 (approx. 2026-08-15), so puzzle #0 epoch is 2026-08-14
const PERNIGHT_EPOCH = "2026-08-14";

const HEADER_RE =
  /^PER\s+NIGHT\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+[—–-]\s+([1-6X])\/6(?:\s*[·•]\s*(\d+(?:\.\d+)?)%\s+off)?/im;
const ROW_RE = /^((?:🟩|🟨|🟧|⬜|⬛){6})\s*$/mu;
const NOTATION_RE = /^pn([1-6X])\/6:([GYOWB]{6})(?::o(\d+))?$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G", "🟨": "Y", "🟧": "O", "⬜": "W", "⬛": "B",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩", Y: "🟨", O: "🟧", W: "⬜", B: "⬛",
};

export const pernightGame: GameDefinition = {
  slug: "pernight",
  name: "Per Night",
  url: "https://www.pernight.app/",
  accentColor: "#0284c7",
  icon: "🏨",
  description:
    "Guess the nightly rate of a real hotel room around the world in 6 tries using temperature-colored clues.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: PERNIGHT_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const ascii = [...(parsed.grid[0] ?? "")].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    const offTenths =
      typeof parsed.metadata?.offPct === "number" && Number.isFinite(parsed.metadata.offPct)
        ? `:o${Math.round(parsed.metadata.offPct * 10)}`
        : "";
    return `pn${tag}/6:${ascii}${offTenths}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    const offPct = m[3] ? Number((Number.parseInt(m[3], 10) / 10).toFixed(1)) : undefined;
    const base = `${m[1]}/6`;
    const summaryLabel = offPct !== undefined ? `${base} · ${offPct.toFixed(1)}% off` : base;
    return {
      summaryLabel,
      grid: [emoji],
      metadata: {
        won,
        guesses: won ? Number.parseInt(m[1]!, 10) : 7,
        ...(offPct !== undefined ? { offPct } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = stripEmojiVariationSelectors(text).match(ROW_RE);
    if (!hm || !rm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    const won = hm[2] !== "X";
    const score = won ? Number.parseInt(hm[2]!, 10) : 7;
    const offPct = hm[3] ? Number(Number.parseFloat(hm[3]).toFixed(1)) : undefined;
    const emojiRow = rm[1]!;
    const baseLabel = won ? `${score}/6` : "X/6";
    const summaryLabel = offPct !== undefined ? `${baseLabel} · ${offPct.toFixed(1)}% off` : baseLabel;

    const base: NotationEncodeInput = {
      gameSlug: "pernight",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(PERNIGHT_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel,
      grid: [emojiRow],
      metadata: { won, guesses: score, ...(offPct !== undefined ? { offPct } : {}) },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
