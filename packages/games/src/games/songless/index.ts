import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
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

const SONGLESS_WIN_RE =
  /^I\s+found\s+the\s+(.+?)\s+song\s+in\s+(\d+(?:\.\d+)?)\s+seconds?\b.*?\[Songless\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\]/im;
const SONGLESS_LOSS_RE =
  /^I\s+couldn['’]t\s+find\s+the\s+(.+?)\s+song\b.*?\[Songless\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\]/im;
const SONGLESS_MULTI_RE = /^Songless\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const SONGLESS_ROW_LINE_RE =
  /^([🟩🟨🟥⬜⬛\s]{5,12})(?:\s+\[([^\]]+)\])?$/u;
const SONGLESS_NOTATION_RE =
  /^sl([1-6X])\/([56]):([GYRWB]{5,6}(?:\/[GYRWB]{5,6}){0,9})$/;

const SONGLESS_EPOCH = "2025-08-28";

const SL_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟥": "R",
  "⬜": "W",
  "⬛": "B",
};

const ASCII_TO_SL: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  R: "🟥",
  W: "⬜",
  B: "⬛",
};

function sanitizeRow(raw: string): string {
  return raw.replace(/\uFE0F/g, "").replace(/[ \t]+/g, "");
}

export const songlessGame: GameDefinition = {
  slug: "songless",
  name: "Songless",
  url: "https://lessgames.com/songless",
  accentColor: "#ec4899",
  icon: "🎵",
  description:
    "Guess the daily song in up to 5 audio snippets from 0.1 to 15 seconds.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: SONGLESS_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    if (parsed.grid.length === 0 || parsed.grid.length > 10) return "";
    const cleaned = parsed.grid.map((row) => sanitizeRow(row));
    const total = cleaned[0] ? [...cleaned[0]].length : 0;
    if (total !== 5 && total !== 6) return "";
    if (cleaned.some((row) => [...row].length !== total)) return "";
    const encoded = encodeTokenRows(cleaned, SL_TO_ASCII);
    const parts = encoded.split("/");
    if (parts.some((p) => !/^[GYRWB]{5,6}$/.test(p))) return "";
    const rawScore = parsed.won
      ? `${Math.max(1, Math.min(total, Math.round(parsed.score)))}`
      : "X";
    return `sl${rawScore}/${total}:${encoded}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(SONGLESS_NOTATION_RE);
    if (!match) return null;

    const rawScore = match[1]!;
    const total = Number.parseInt(match[2]!, 10);
    if (rawScore !== "X") {
      const n = Number.parseInt(rawScore, 10);
      if (n < 1 || n > total) return null;
    }

    const asciiRows = match[3]!.split("/");
    if (asciiRows.length === 0 || asciiRows.length > 10) return null;
    if (asciiRows.some((row) => row.length !== total)) return null;

    const grid = decodeTokenRows(match[3]!, ASCII_TO_SL);
    if (!grid || grid.length !== asciiRows.length) return null;

    const guesses = rawScore === "X" ? total : Number.parseInt(rawScore, 10);
    return {
      summaryLabel: rawScore === "X" ? `X/${total}` : `${guesses}/${total}`,
      grid,
      metadata: { guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);

    const winMatch = text.match(SONGLESS_WIN_RE);
    const lossMatch = winMatch ? null : text.match(SONGLESS_LOSS_RE);
    const multiMatch =
      winMatch || lossMatch ? null : text.match(SONGLESS_MULTI_RE);

    let mode: "win" | "loss" | "multi" | null = null;
    let puzzleNumber = 0;
    let categoryName: string | undefined;

    if (winMatch) {
      mode = "win";
      categoryName = winMatch[1]!.trim();
      puzzleNumber = parseFormattedInt(winMatch[3]!);
    } else if (lossMatch) {
      mode = "loss";
      categoryName = lossMatch[1]!.trim();
      puzzleNumber = parseFormattedInt(lossMatch[2]!);
    } else if (multiMatch) {
      mode = "multi";
      puzzleNumber = parseFormattedInt(multiMatch[1]!);
    }

    if (!mode || puzzleNumber <= 0) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const rows: Array<{ emoji: string; ascii: string; label?: string }> = [];
    for (const line of lines) {
      const rm = line.match(SONGLESS_ROW_LINE_RE);
      if (!rm) continue;
      const cleaned = sanitizeRow(rm[1]!);
      const len = [...cleaned].length;
      if (len !== 5 && len !== 6) continue;
      const ascii = encodeTokenRows([cleaned], SL_TO_ASCII);
      if (!/^[GYRWB]{5,6}$/.test(ascii)) continue;
      const canonical = decodeTokenRows(ascii, ASCII_TO_SL);
      if (!canonical?.[0]) continue;
      rows.push({
        emoji: canonical[0],
        ascii,
        ...(rm[2] ? { label: rm[2].trim() } : {}),
      });
    }

    if (rows.length === 0 || rows.length > 10) return null;
    const totalSteps = rows[0]!.ascii.length;
    if (rows.some((r) => r.ascii.length !== totalSteps)) return null;

    let won: boolean;
    let score: number;
    let puzzleTitle: string | undefined;

    if (mode === "win" || mode === "loss") {
      if (rows.length !== 1) return null;
      const greenIdx = rows[0]!.ascii.indexOf("G");
      if (mode === "win") {
        if (greenIdx === -1) return null;
        won = true;
        score = greenIdx + 1;
      } else {
        if (greenIdx !== -1) return null;
        won = false;
        score = totalSteps + 1;
      }
      if (categoryName) puzzleTitle = categoryName;
    } else {
      const topHits = rows.find(
        (r) => r.label?.toLowerCase() === "top hits",
      );
      let primary = topHits;
      if (!primary) {
        let bestIdx = Number.POSITIVE_INFINITY;
        for (const row of rows) {
          const idx = row.ascii.indexOf("G");
          if (idx !== -1 && idx < bestIdx) {
            bestIdx = idx;
            primary = row;
          }
        }
      }
      if (!primary) primary = rows[0]!;
      const greenIdx = primary.ascii.indexOf("G");
      won = greenIdx !== -1;
      score = won ? greenIdx + 1 : totalSteps + 1;
    }

    const guesses = won ? score : totalSteps;
    const puzzleDate = getPuzzleDateFromEpoch(SONGLESS_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "songless",
      puzzleNumber,
      puzzleDate,
      ...(puzzleTitle ? { puzzleTitle } : {}),
      score,
      maxScore: totalSteps,
      won,
      summaryLabel: won ? `${score}/${totalSteps}` : `X/${totalSteps}`,
      grid: rows.map((r) => r.emoji),
      metadata: { guesses },
    };

    const notation = this.encodeNotation(base);
    if (!SONGLESS_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
