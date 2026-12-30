import { normalizeShareText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const SPIREDLE_EPOCH = "2025-01-01";

const HEADER_RE = /^Spiredle\s+(\d{4}-\d{2}-\d{2})\s*$/im;
const WIN_RE = /^I\s+solved\s+today['’]s\s+Spiredle\s+in\s+(\d+)\s+guess(?:es)?!\s*$/im;
const LOSE_RE = /^I\s+didn['’]t\s+guess\s+today['’]s\s+card\.\s+Can\s+you\s+do\s+better\?\s*$/im;
const ROW_RE = /^[🟩🟧🟥]{6}$/u;
const NOTATION_RE = /^spd(\d+)([wx]):([GOR]{6}(?:\/[GOR]{6})*)$/;

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => (ch === "🟩" ? "G" : ch === "🟧" ? "O" : "R"))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code]
    .map((ch) => (ch === "G" ? "🟩" : ch === "O" ? "🟧" : "🟥"))
    .join("");
}

export const spiredleGame: GameDefinition = {
  slug: "spiredle",
  name: "Spiredle",
  url: "https://spiredle.com/",
  accentColor: "#567e89",
  icon: "🗼",
  description:
    "Guess the daily Slay the Spire card using rarity, type, energy cost, character, and keyword clues.",
  direction: "lower_better",
  maxScore: 20,
  epochDate: SPIREDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const asciiRows = (parsed.grid ?? []).map(rowToAscii);
    if (asciiRows.length === 0 || asciiRows.some((r) => r.length !== 6)) return "";
    const guesses = Math.max(1, Math.round(parsed.score));
    return `spd${guesses}${parsed.won ? "w" : "x"}:${asciiRows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const guesses = Number.parseInt(m[1]!, 10);
    const won = m[2] === "w";
    const asciiRows = m[3]!.split("/");
    const unit = guesses === 1 ? "guess" : "guesses";
    return {
      summaryLabel: won ? `${guesses} ${unit}` : `X (${guesses} ${unit})`,
      grid: asciiRows.map(asciiToRow),
      metadata: { won, guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const wm = text.match(WIN_RE);
    const lm = !wm ? text.match(LOSE_RE) : null;
    if (!wm && !lm) return null;

    const won = Boolean(wm);
    const asciiRows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l))
      .map(rowToAscii);
    if (asciiRows.length === 0) return null;

    const guesses = wm ? Number.parseInt(wm[1]!, 10) : asciiRows.length;
    if (!Number.isFinite(guesses) || guesses < 1) return null;

    const puzzleDate = hm[1]!;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const unit = guesses === 1 ? "guess" : "guesses";

    const base: NotationEncodeInput = {
      gameSlug: "spiredle",
      puzzleNumber,
      puzzleDate,
      score: guesses,
      maxScore: 20,
      won,
      summaryLabel: won ? `${guesses} ${unit}` : `X (${guesses} ${unit})`,
      grid: asciiRows.map(asciiToRow),
      metadata: { won, guesses },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
