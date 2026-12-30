import { normalizeShareText, parseFormattedInt,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// main-VLQGKH7H.js: puzzle epoch 2023-02-27
const WHERETAKEN_EPOCH = "2023-02-27";

const HEADER_RE =
  /^(?:📷\s*)?#WhereTaken🌎\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+\((\d{2})\.(\d{2})\.(\d{4})\)\s+([1-6X])\/6(#HardMode|#ExpertMode)?(?=\s|$)/imu;
const ROW_RE = /^((?:🟦|🟨|⬜)+)(⬆️|↗️|➡️|↘️|⬇️|↙️|⬅️|↖️|🎉|✅|❌|⬆|↗|➡|↘|⬇|↙|⬅|↖)\s*$/u;
const STARS_RE = /^(⭐+)\s*$/u;
const NOTATION_RE = /^wt([1-6X])([he]?):([BYW]+[0-7JCE](?:\/[BYW]+[0-7JCE])*)(?::s([1-4]))?$/;

const SQ_TO_A: Record<string, string> = { "🟦": "B", "🟨": "Y", "⬜": "W" };
const A_TO_SQ: Record<string, string> = { B: "🟦", Y: "🟨", W: "⬜" };

const DIR_TO_A: Record<string, string> = {
  "⬆️": "0", "⬆": "0",
  "↗️": "1", "↗": "1",
  "➡️": "2", "➡": "2",
  "↘️": "3", "↘": "3",
  "⬇️": "4", "⬇": "4",
  "↙️": "5", "↙": "5",
  "⬅️": "6", "⬅": "6",
  "↖️": "7", "↖": "7",
  "🎉": "J",
  "✅": "C",
  "❌": "E",
};
const A_TO_DIR: Record<string, string> = {
  "0": "⬆️",
  "1": "↗️",
  "2": "➡️",
  "3": "↘️",
  "4": "⬇️",
  "5": "↙️",
  "6": "⬅️",
  "7": "↖️",
  J: "🎉",
  C: "✅",
  E: "❌",
};

export function formatDotDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}.${m}.${y}`;
}

function encodeRow(row: string): string {
  const m = row.match(ROW_RE);
  if (!m) return "";
  const sq = [...m[1]!].map((c) => SQ_TO_A[c] ?? "").join("");
  const dir = DIR_TO_A[m[2]!] ?? "";
  return sq && dir ? `${sq}${dir}` : "";
}

function decodeRow(code: string): string | null {
  const m = code.match(/^([BYW]+)([0-7JCE])$/);
  if (!m) return null;
  const sq = [...m[1]!].map((c) => A_TO_SQ[c] ?? "").join("");
  const dir = A_TO_DIR[m[2]!] ?? "";
  return sq && dir ? `${sq}${dir}` : null;
}

export const wheretakenGame: GameDefinition = {
  slug: "wheretaken",
  name: "WhereTaken",
  url: "https://wheretaken.teuteuf.fr/",
  accentColor: "#2563eb",
  icon: "📷",
  description:
    "Guess which country a daily travel photograph was taken in using distance, direction, and bonus round clues: by Teuteuf Games.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: WHERETAKEN_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const grid = parsed.grid ?? [];
    const starsLine = grid.length > 0 && STARS_RE.test(grid[grid.length - 1]!) ? grid[grid.length - 1]! : "";
    const rowLines = starsLine ? grid.slice(0, -1) : grid;
    const encodedRows = rowLines.map(encodeRow);
    if (encodedRows.length === 0 || encodedRows.some((r) => !r)) return "";
    const mode = parsed.metadata?.difficulty === "hard"
      ? "h"
      : parsed.metadata?.difficulty === "veryhard"
        ? "e"
        : "";
    const tag = parsed.won ? String(Math.max(1, Math.min(6, Math.round(parsed.score)))) : "X";
    const starCount = starsLine ? [...starsLine].length : 0;
    const starPart = starCount >= 1 && starCount <= 4 ? `:s${starCount}` : "";
    return `wt${tag}${mode}:${encodedRows.join("/")}${starPart}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const difficulty = m[2] === "h" ? "hard" : m[2] === "e" ? "veryhard" : "normal";
    const rows: string[] = [];
    for (const part of m[3]!.split("/")) {
      const dec = decodeRow(part);
      if (!dec) return null;
      rows.push(dec);
    }
    const stars = m[4] ? Number.parseInt(m[4], 10) : 0;
    if (stars > 0) rows.push("⭐".repeat(stars));
    const guesses = won ? Number.parseInt(m[1]!, 10) : 7;
    return {
      summaryLabel: won ? `${guesses}/6` : "X/6",
      grid: rows,
      metadata: { guesses, difficulty, stars },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 0) return null;
    const puzzleDate = `${hm[4]}-${hm[3]}-${hm[2]}`;
    const won = hm[5] !== "X";
    const guesses = won ? Number.parseInt(hm[5]!, 10) : 7;
    const difficulty = hm[6] === "#HardMode"
      ? "hard"
      : hm[6] === "#ExpertMode"
        ? "veryhard"
        : "normal";

    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const rows: string[] = [];
    let stars = 0;
    for (const line of lines) {
      if (ROW_RE.test(stripEmojiVariationSelectors(line))) {
        rows.push(line);
      } else {
        const sm = line.match(STARS_RE);
        if (sm) stars = Math.min(4, [...sm[1]!].length);
      }
    }
    if (rows.length === 0) return null;
    const grid = stars > 0 ? [...rows, "⭐".repeat(stars)] : rows;

    const base: NotationEncodeInput = {
      gameSlug: "wheretaken",
      puzzleNumber,
      puzzleDate,
      score: guesses,
      maxScore: 6,
      won,
      summaryLabel: won ? `${guesses}/6` : "X/6",
      grid,
      metadata: { guesses, difficulty, stars },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
