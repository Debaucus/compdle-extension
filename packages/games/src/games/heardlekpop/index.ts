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

// kpop.heardledecades.com/config.js: startDate = "2022-10-28" (#1), epoch #0 = 2022-10-27
const EPOCH = "2022-10-27";

const HEADER_RE =
  /^Heardle\s+K-Pop!\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s*·\s*(?:🎵\s*(Classic)|🎤\s*(Hook)))?(?:\s*·\s*⏱️?\s*(Custom))?\s*$/im;
const ROW_RE =
  /^\s*(?:[🔊🔉🔈🔇]\s*)?((?:(?:🟩|🟨|🟥|⬛|⬜)\uFE0F?){6})\s*$/mu;
const NOTATION_RE = /^hkp([1-6X])\/6:([GYRBW]{6})(?::([ch])(u?))?$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
  "⬛": "B",
  "⬜": "W",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
  B: "⬛",
  W: "⬜",
};

function toAscii(raw: string): string {
  return [...raw.replace(/\uFE0F/g, "")]
    .map((ch) => EMOJI_TO_ASCII[ch] ?? "")
    .join("");
}

function speakerFor(won: boolean, guesses: number): string {
  if (!won) return "🔇";
  if (guesses < 2) return "🔊";
  if (guesses < 4) return "🔉";
  return "🔈";
}

export const heardlekpopGame: GameDefinition = {
  slug: "heardlekpop",
  name: "Heardle K-pop",
  url: "https://kpop.heardledecades.com/",
  accentColor: "#ec4899",
  icon: "🎤",
  description:
    "Identify the daily K-pop track from short audio clips in six tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const cleaned = (parsed.grid[0] ?? "")
      .replace(/^[🔊🔉🔈🔇]\s*/u, "")
      .trim();
    const ascii = toAscii(cleaned);
    if (ascii.length !== 6) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    if (!/^[1-6X]$/.test(tag)) return "";
    const mode =
      parsed.metadata?.mode === "classic"
        ? "c"
        : parsed.metadata?.mode === "hook"
          ? "h"
          : "";
    const custom = parsed.metadata?.customTiming === true ? "u" : "";
    return `hkp${tag}/6:${ascii}${mode ? `:${mode}${custom}` : ""}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const guesses = won ? Number.parseInt(m[1]!, 10) : 7;
    const emoji = [...m[2]!].map((ch) => ASCII_TO_EMOJI[ch] ?? "").join("");
    const mode = m[3] === "c" ? "classic" : m[3] === "h" ? "hook" : undefined;
    const customTiming = m[4] === "u";
    return {
      summaryLabel: `${m[1]}/6`,
      grid: [`${speakerFor(won, guesses)}${emoji}`],
      metadata: {
        won,
        guesses,
        ...(mode ? { mode } : {}),
        ...(customTiming ? { customTiming: true } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const rm = text.match(ROW_RE);
    if (!hm || !rm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const ascii = toAscii(rm[1]!);
    if (ascii.length !== 6) return null;

    const mode = hm[2] ? "classic" : hm[3] ? "hook" : undefined;
    const customTiming = Boolean(hm[4]);
    const greenIdx = ascii.indexOf("G");
    const won = greenIdx >= 0;
    const score = won ? greenIdx + 1 : 7;
    const summaryLabel = won ? `${score}/6` : "X/6";
    const canonicalEmoji = [...ascii]
      .map((ch) => ASCII_TO_EMOJI[ch] ?? "")
      .join("");

    const base: NotationEncodeInput = {
      gameSlug: "heardlekpop",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel,
      grid: [`${speakerFor(won, score)}${canonicalEmoji}`],
      metadata: {
        won,
        guesses: score,
        ...(mode ? { mode } : {}),
        ...(customTiming ? { customTiming: true } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
