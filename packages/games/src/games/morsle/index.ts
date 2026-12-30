import { normalizeShareText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const MORSLE_EPOCH = "2024-01-01";

const HEADER_RE = /^Morsle\s+(\d{4}-\d{2}-\d{2}):\s*([1-6X])\/6\s*$/im;
const ROW_RE = /^[🟩🟨⬛⬜]{5}$/u;
const NOTATION_RE = /^mrs([1-6X]):([GYB]{5}(?:\/[GYB]{5}){0,5})$/;

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => (ch === "🟩" ? "G" : ch === "🟨" ? "Y" : "B"))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code]
    .map((ch) => (ch === "G" ? "🟩" : ch === "Y" ? "🟨" : "⬛"))
    .join("");
}

export const morsleGame: GameDefinition = {
  slug: "morsle",
  name: "Morsle",
  url: "https://decipher.wiki/morsle",
  accentColor: "#0284c7",
  icon: "📡",
  description:
    "Decode and guess the daily 5-letter word in Morse code in up to 6 tries.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: MORSLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const asciiRows = (parsed.grid ?? []).map(rowToAscii);
    if (asciiRows.length < 1 || asciiRows.length > 6 || asciiRows.some((r) => r.length !== 5)) {
      return "";
    }
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    return `mrs${tag}:${asciiRows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const asciiRows = m[2]!.split("/");
    return {
      summaryLabel: won ? `${m[1]}/6` : "X/6",
      grid: asciiRows.map(asciiToRow),
      metadata: { won },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleDate = hm[1]!;
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const won = hm[2]!.toUpperCase() !== "X";
    const asciiRows = text
      .split("\n")
      .map((l) => l.trim().replace(/\uFE0F/g, ""))
      .filter((l) => ROW_RE.test(l))
      .map(rowToAscii);
    if (asciiRows.length < 1 || asciiRows.length > 6) return null;

    const score = won ? Number.parseInt(hm[2]!, 10) : 7;
    const base: NotationEncodeInput = {
      gameSlug: "morsle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${score}/6` : "X/6",
      grid: asciiRows.map(asciiToRow),
      metadata: { won },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
