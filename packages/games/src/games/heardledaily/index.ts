import {
  normalizeShareText,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^Heardle\s*•\s*(\d{4}-\d{2}-\d{2})\s*$/im;
const SCORE_RE = /^([1-6X])\/6\s*$/m;
const ROW_RE = /^(?:🔊\s*)?((?:(?:🟩|🟥|⬛|⬜)\uFE0F?){6})\s*$/mu;
const NOTATION_RE = /^hdi([1-6X])\/6:([GRBW]{6})$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟥": "R",
  "⬛": "B",
  "⬜": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  R: "🟥",
  B: "⬛",
  W: "⬜",
};

function toAscii(raw: string): string {
  return [...raw.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

export const heardledailyGame: GameDefinition = {
  slug: "heardledaily",
  name: "Heardle Daily",
  url: "https://www.heardle.info/daily/",
  accentColor: "#16a34a",
  icon: "🎵",
  description:
    "Guess the daily song from progressively longer audio clips in six tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: "2025-01-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const cleaned = (parsed.grid[0] ?? "").replace(/^🔊\s*/u, "").trim();
    const ascii = toAscii(cleaned);
    if (ascii.length !== 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    return `hdi${tag}/6:${ascii}`;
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
    const sm = text.match(SCORE_RE);
    const rm = text.match(ROW_RE);
    if (!hm || !rm) return null;

    const puzzleDate = hm[1]!;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const ascii = toAscii(rm[1]!);
    if (ascii.length !== 6) return null;

    const greenIdx = ascii.indexOf("G");
    const won = sm ? sm[1] !== "X" : greenIdx >= 0;
    const score = won
      ? sm && sm[1] !== "X"
        ? Number.parseInt(sm[1]!, 10)
        : greenIdx + 1
      : 7;
    if (won && (score < 1 || score > 6)) return null;

    const summaryLabel = won ? `${score}/6` : "X/6";
    const canonicalEmoji = [...ascii]
      .map((ch) => ASCII_TO_EMOJI[ch] ?? "")
      .join("");

    const base: NotationEncodeInput = {
      gameSlug: "heardledaily",
      puzzleNumber,
      puzzleDate,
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
