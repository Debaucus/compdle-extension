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

// Verified in https://chrono.quest/scripts/basketball.js (calculateGameId: 2022-09-11 America/New_York)
const CHRONO_NBA_EPOCH = "2022-09-11";

const HEADER_RE =
  /^(?:(?:🥇|🥈|🥉|😬)\s+)?CHRONO:\s*BASKETBALL(?:\s*(?:🏀|🏈))?\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/imu;
const ROW_RE = /^((?:🟢|⚪️|⚪){3,10})\s*$/u;
const TIME_RE = /^⏱:?\s*(\d+(?:\.\d+)?)\s*$/mu;
const NOTATION_RE =
  /^cnb([1-3X])t(\d{1,5}):([GW]{3,10}(?:\/[GW]{3,10}){0,2})$/;

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => (ch === "🟢" ? "G" : ch === "⚪" ? "W" : ""))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => (ch === "G" ? "🟢" : "⚪️")).join("");
}

function medalFor(won: boolean, tries: number): string {
  if (!won) return "😬";
  return ["🥇", "🥈", "🥉"][tries - 1] ?? "😬";
}

export const chrononbaGame: GameDefinition = {
  slug: "chrononba",
  name: "Chrono NBA",
  url: "https://chrono.quest/basketball.html",
  accentColor: "#ea580c",
  icon: "🏀",
  description:
    "Put five basketball history moments in chronological order in up to three tries.",
  direction: "lower_better",
  maxScore: 3,
  epochDate: CHRONO_NBA_EPOCH,
  resetUtcHour: 5,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = (parsed.grid ?? []).map(rowToAscii);
    if (rows.length === 0 || rows.length > 3 || rows.some((r) => r.length < 3))
      return "";
    const tenths = Math.max(
      0,
      Math.min(99999, Math.round(Number(parsed.metadata?.seconds ?? 0) * 10)),
    );
    const tag = parsed.won
      ? String(Math.max(1, Math.min(3, Math.round(parsed.score))))
      : "X";
    return `cnb${tag}t${tenths}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const tries = won ? Number.parseInt(m[1]!, 10) : 4;
    const seconds = Number.parseInt(m[2]!, 10) / 10;
    const rows = m[3]!.split("/").map(asciiToRow);
    return {
      summaryLabel: won ? `${tries}/3` : "X/3",
      grid: rows,
      metadata: { tries, seconds },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    const rawRows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (rawRows.length === 0 || rawRows.length > 3) return null;

    const asciiRows = rawRows.map(rowToAscii);
    const lastRow = asciiRows[asciiRows.length - 1]!;
    const won = /^[G]+$/.test(lastRow);
    const tries = won ? asciiRows.length : 4;
    const tm = text.match(TIME_RE);
    const seconds = tm ? Number.parseFloat(tm[1]!) : 0;
    const grid = asciiRows.map(asciiToRow);

    const base: NotationEncodeInput = {
      gameSlug: "chrononba",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(CHRONO_NBA_EPOCH, puzzleNumber),
      score: tries,
      maxScore: 3,
      won,
      summaryLabel: won ? `${tries}/3` : "X/3",
      grid,
      metadata: { tries, seconds, medal: medalFor(won, tries) },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
