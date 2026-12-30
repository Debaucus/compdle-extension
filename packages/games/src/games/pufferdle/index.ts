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

// Verified against live pufferdle.com bundle: Fn = new Date(2023, 7, 14) -> Aug 14, 2023 (#0)
const PUFFERDLE_EPOCH = "2023-08-14";

const HEADER_RE = /^Pufferdle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X])\/6(\*)?\s*$/im;
const ROW_RE = /^[🟩🟨⬛⬜]{5}$/u;
const BADGE_RE = /^[🎣👑⭐\uFE0F]+$/u;
const NOTATION_RE = /^pfd([1-6X])(h?)(c?)(t?)(p?):([GYB]{5}(?:\/[GYB]{5}){0,5})$/;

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

export const pufferdleGame: GameDefinition = {
  slug: "pufferdle",
  name: "Pufferdle",
  url: "https://pufferdle.com/",
  accentColor: "#0ea5e9",
  icon: "🐡",
  description:
    "Catch and identify the daily Stardew Valley fish in up to 6 guesses using season, weather, location, and time clues.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: PUFFERDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const asciiRows = (parsed.grid ?? []).map(rowToAscii);
    if (asciiRows.length < 1 || asciiRows.length > 6) return "";
    if (asciiRows.some((r) => r.length !== 5)) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    const flags = [
      parsed.metadata?.hardMode === true ? "h" : "",
      parsed.metadata?.caught === true ? "c" : "",
      parsed.metadata?.treasure === true ? "t" : "",
      parsed.metadata?.perfect === true ? "p" : "",
    ].join("");
    return `pfd${tag}${flags}:${asciiRows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const hardMode = m[2] === "h";
    const caught = m[3] === "c";
    const treasure = m[4] === "t";
    const perfect = m[5] === "p";
    const asciiRows = m[6]!.split("/");
    const suffix = hardMode ? "*" : "";
    return {
      summaryLabel: won ? `${m[1]}/6${suffix}` : `X/6${suffix}`,
      grid: asciiRows.map(asciiToRow),
      metadata: { won, hardMode, caught, treasure, perfect },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const puzzleDate = getPuzzleDateFromEpoch(PUFFERDLE_EPOCH, puzzleNumber);
    const won = hm[2]!.toUpperCase() !== "X";
    const hardMode = Boolean(hm[3]);

    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const badgeLine = lines.find((l) => BADGE_RE.test(l)) ?? "";
    const caught = badgeLine.includes("🎣");
    const treasure = badgeLine.includes("👑");
    const perfect = badgeLine.includes("⭐");

    const gridLines = lines.filter((l) => ROW_RE.test(l));
    if (gridLines.length < 1 || gridLines.length > 6) return null;

    const score = won ? Number.parseInt(hm[2]!, 10) : 7;
    const asciiRows = gridLines.map(rowToAscii);
    const suffix = hardMode ? "*" : "";

    const base: NotationEncodeInput = {
      gameSlug: "pufferdle",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${score}/6${suffix}` : `X/6${suffix}`,
      grid: asciiRows.map(asciiToRow),
      metadata: { won, hardMode, caught, treasure, perfect },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
