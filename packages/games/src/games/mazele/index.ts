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

// main.e7f74827.js: puzzle #0 epoch is 2023-03-28, max guesses b = 6
const MAZELE_EPOCH = "2023-03-28";

const HEADER_RE = /^Mazele\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+([1-6X?])\/6(?=\s|$)/im;
const ROW_RE = /^(⬇️|⬇|➡️|➡)((?:⬛️|⬛|🟨|🟩)+)\s*$/u;
const NOTATION_RE = /^mz([1-6X]):([DR][KYG]+(?:\/[DR][KYG]+)*)$/;

function stripVS16(s: string): string {
  return s.replace(/\uFE0F/g, "");
}

function encodeRow(row: string): string {
  const clean = stripVS16(row.trim());
  const prefix = clean.startsWith("⬇") ? "D" : clean.startsWith("➡") ? "R" : "";
  if (!prefix) return "";
  const body = [...clean.slice(1)]
    .map((c) => (c === "🟩" ? "G" : c === "🟨" ? "Y" : c === "⬛" ? "K" : ""))
    .join("");
  return body ? `${prefix}${body}` : "";
}

function decodeRow(code: string): string | null {
  const prefix = code[0] === "D" ? "⬇️" : code[0] === "R" ? "➡️" : "";
  if (!prefix) return null;
  const body = [...code.slice(1)]
    .map((c) => (c === "G" ? "🟩" : c === "Y" ? "🟨" : c === "K" ? "⬛️" : ""))
    .join("");
  return body ? `${prefix}${body}` : null;
}

export const mazeleGame: GameDefinition = {
  slug: "mazele",
  name: "Mazele",
  url: "https://mazele.io/",
  accentColor: "#16a34a",
  icon: "🧩",
  description:
    "Deduce the daily hidden grid maze in six guesses using Wordle-style row and column wall clues.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: MAZELE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = (parsed.grid ?? []).map(encodeRow);
    if (rows.length === 0 || rows.some((r) => !r)) return "";
    const tag = parsed.won ? String(Math.max(1, Math.min(6, Math.round(parsed.score)))) : "X";
    return `mz${tag}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const guesses = won ? Number.parseInt(m[1]!, 10) : 7;
    const grid: string[] = [];
    for (const part of m[2]!.split("/")) {
      const dec = decodeRow(part);
      if (!dec) return null;
      grid.push(dec);
    }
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
    const won = hm[2] !== "X" && hm[2] !== "?";
    const guesses = won ? Number.parseInt(hm[2]!, 10) : 7;

    const rawRows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (rawRows.length === 0) return null;
    const grid = rawRows.map((r) => decodeRow(encodeRow(r))!).filter(Boolean);
    if (grid.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "mazele",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(MAZELE_EPOCH, puzzleNumber),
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
