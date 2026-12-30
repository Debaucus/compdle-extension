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

// #1 launched on 2025-02-09, so puzzle #0 epoch is 2025-02-08
const GTA_EPOCH = "2025-02-08";
const MAX_GUESSES = 4;

const HEADER_RE = /^#GuessTheAngle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\*?\b/im;
const ROW_RE = /^(?:📐\s*)?((?:🟥|🟨|🟩|⬜|⬛){4})\s*$/mu;
const NOTATION_RE = /^ga([1-4X])\/4:([RGYW]{4})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟥": "R", "⬛": "R", "🟨": "Y", "🟩": "G", "⬜": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  R: "🟥", Y: "🟨", G: "🟩", W: "⬜",
};

export const guesstheangleGame: GameDefinition = {
  slug: "guesstheangle",
  name: "Guess The Angle",
  url: "https://guesstheangle.wtf/",
  accentColor: "#ef4444",
  icon: "📐",
  description:
    "Estimate the daily displayed angle in degrees within 4 guesses using color-coded proximity feedback.",
  direction: "lower_better",
  maxScore: 4,
  epochDate: GTA_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const row = parsed.grid[0] ?? "";
    const cleaned = row.replace(/^📐\s*/u, "").trim();
    const ascii = [...cleaned].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== MAX_GUESSES) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-4X]$/.test(tag)) return "";
    return `ga${tag}/4:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${m[1]}/4`,
      grid: [`📐 ${emoji}`],
      metadata: { won, guesses: won ? Number.parseInt(m[1]!, 10) : MAX_GUESSES + 1 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = stripEmojiVariationSelectors(text).match(ROW_RE);
    if (!hm || !rm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;
    const ascii = [...rm[1]!].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== MAX_GUESSES) return null;
    const greenIdx = ascii.indexOf("G");
    const won = greenIdx >= 0;
    const score = won ? greenIdx + 1 : MAX_GUESSES + 1;
    const summaryLabel = won ? `${score}/4` : "X/4";
    const canonicalEmoji = [...ascii].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");

    const base: NotationEncodeInput = {
      gameSlug: "guesstheangle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(GTA_EPOCH, puzzleNumber),
      score,
      maxScore: MAX_GUESSES,
      won,
      summaryLabel,
      grid: [`📐 ${canonicalEmoji}`],
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
