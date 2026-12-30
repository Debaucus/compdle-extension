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

// main.0f022ebd.js: puzzle_start_date = new Date("5/04/2023") (#1), epoch #0 = 2023-05-03
const GTA_EPOCH = "2023-05-03";

const HEADER_RE = /^#GuessTheAudio\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b/im;
const ROW_RE = /^(?:🔊\s*)?((?:🟥|🟨|🟩|⬜|⬛){6})\s*$/mu;
const NOTATION_RE = /^ga([1-6X])\/6:([RGYW]{6})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟥": "R", "⬛": "R", "🟨": "Y", "🟩": "G", "⬜": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  R: "🟥", Y: "🟨", G: "🟩", W: "⬜",
};

export const guesstheaudioGame: GameDefinition = {
  slug: "guesstheaudio",
  name: "Guess The Audio",
  url: "https://guesstheaudio.com/",
  accentColor: "#2563eb",
  icon: "🔊",
  description:
    "Identify the daily song from short audio clips in six guesses or fewer.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: GTA_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const cleaned = (parsed.grid[0] ?? "").replace(/^🔊\s*/u, "").trim();
    const ascii = [...cleaned].map((ch) => EMOJI_TO_ASCII[ch] ?? "").join("");
    if (ascii.length !== 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    return `ga${tag}/6:${ascii}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    return {
      summaryLabel: `${m[1]}/6`,
      grid: [`🔊 ${emoji}`],
      metadata: { won, guesses: won ? Number.parseInt(m[1]!, 10) : 7 },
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
    if (ascii.length !== 6) return null;
    const greenIdx = ascii.indexOf("G");
    const won = greenIdx >= 0;
    const score = won ? greenIdx + 1 : 7;
    const summaryLabel = won ? `${score}/6` : "X/6";
    const canonicalEmoji = [...ascii].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");

    const base: NotationEncodeInput = {
      gameSlug: "guesstheaudio",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(GTA_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel,
      grid: [`🔊 ${canonicalEmoji}`],
      metadata: { won, guesses: score },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
