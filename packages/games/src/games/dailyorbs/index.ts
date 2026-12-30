import { encodeTokenRows } from "../../notation.js";
import {
  getPuzzleNumberForDate,
  normalizeShareText,
  parseDateFromText,
} from "../../normalize.js";
import type {
  ComparableScore,
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const DAILYORBS_HINT_RE = /\bDaily\s*Orbs\b|dailyorbs\.com/i;
const DAILYORBS_ROW_RE = /^(?:[🟣🟢🔵🟠🟡🔴💜💚💙🧡💛❤]+🏆?|🏆)$/u;
const DAILYORBS_NOTATION_RE = /^[PGBOYRpgboyr]+(?:\/[PGBOYRpgboyr]+)*\/?T?$/;
// Daily Orbs archive begins 2026-04-17, so puzzle #0 epoch is 2026-04-16
const DAILYORBS_EPOCH = "2026-04-16";

const DAILYORBS_TO_ASCII: Record<string, string> = {
  "🟣": "P",
  "🟢": "G",
  "🔵": "B",
  "🟠": "O",
  "🟡": "Y",
  "🔴": "R",
  "💜": "p",
  "💚": "g",
  "💙": "b",
  "🧡": "o",
  "💛": "y",
  "❤": "r",
  "🏆": "T",
};

const ASCII_TO_DAILYORBS: Record<string, string> = {
  P: "🟣",
  G: "🟢",
  B: "🔵",
  O: "🟠",
  Y: "🟡",
  R: "🔴",
  p: "💜",
  g: "💚",
  b: "💙",
  o: "🧡",
  y: "💛",
  r: "❤️",
  T: "🏆",
};

const ORB_ASCII_SET = new Set(["P", "G", "B", "O", "Y", "R"]);
const HEART_ASCII_SET = new Set(["p", "g", "b", "o", "y", "r"]);

function stripVariationSelectors(value: string): string {
  return value.replace(/\uFE0F/g, "");
}

/**
 * Format a compact ASCII Daily Orbs sequence into display lines,
 * breaking onto a new line whenever the colour changes and placing
 * the trophy on its own final line.
 */
function formatDailyOrbsGrid(compactAscii: string): string[] | null {
  const rows: string[] = [];
  let currentRow = "";
  let currentColor: string | null = null;

  for (const ch of compactAscii) {
    const token = ASCII_TO_DAILYORBS[ch];
    if (!token) return null;

    if (ch === "T") {
      if (currentRow) {
        rows.push(currentRow);
        currentRow = "";
        currentColor = null;
      }
      rows.push(token);
      continue;
    }

    const color = ch.toLowerCase();
    if (currentColor !== null && color !== currentColor) {
      rows.push(currentRow);
      currentRow = "";
    }
    currentRow += token;
    currentColor = color;
  }

  if (currentRow) {
    rows.push(currentRow);
  }

  return rows.length > 0 ? rows : null;
}

function summarizeDailyOrbs(
  won: boolean,
  mistakes: number,
  orbs: number,
): string {
  if (!won) return `X (${orbs}/6)`;
  if (mistakes === 0) return "Perfect (0 mistakes)";
  return `${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"}`;
}

function getSolvedOrbs(entry: ComparableScore): number {
  if (!entry.notation) return -1;
  const decoded = dailyorbsGame.decodeNotation(
    entry.notation,
    entry.notationVersion ?? 1,
  );
  return typeof decoded?.metadata.orbs === "number" ? decoded.metadata.orbs : -1;
}

export const dailyorbsGame: GameDefinition = {
  slug: "dailyorbs",
  name: "Daily Orbs",
  url: "https://dailyorbs.com",
  accentColor: "#a855f7",
  icon: "🔮",
  description:
    "Collect 6 orbs across four daily trivia and wordplay puzzles before running out of hearts.",
  direction: "lower_better",
  maxScore: 12,
  epochDate: DAILYORBS_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const joined = parsed.grid.map(stripVariationSelectors).join("");
    return encodeTokenRows([joined], DAILYORBS_TO_ASCII);
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1 || !DAILYORBS_NOTATION_RE.test(notation)) return null;
    const compact = notation.replace(/\//g, "");
    const grid = formatDailyOrbsGrid(compact);
    if (!grid) return null;

    let orbs = 0;
    let mistakes = 0;
    let hasTrophy = false;
    for (const ch of compact) {
      if (ORB_ASCII_SET.has(ch)) orbs += 1;
      else if (HEART_ASCII_SET.has(ch)) mistakes += 1;
      else if (ch === "T") hasTrophy = true;
    }

    const won = hasTrophy || orbs >= 6;
    return {
      summaryLabel: summarizeDailyOrbs(won, mistakes, orbs),
      grid,
      metadata: { orbs, mistakes },
    };
  },
  compareScores(a: ComparableScore, b: ComparableScore): number {
    if (!a.won && !b.won) {
      const aOrbs = getSolvedOrbs(a);
      const bOrbs = getSolvedOrbs(b);
      if (aOrbs !== bOrbs) return bOrbs - aOrbs;
    }
    return a.score - b.score;
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!DAILYORBS_HINT_RE.test(text)) return null;

    const puzzleDate = parseDateFromText(text);
    if (!puzzleDate) return null;

    const lines = text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const matchedRows: string[] = [];
    for (const line of lines) {
      const cleaned = stripVariationSelectors(line);
      if (DAILYORBS_ROW_RE.test(cleaned)) {
        matchedRows.push(cleaned);
      }
    }

    if (matchedRows.length === 0) return null;

    const notation = encodeTokenRows([matchedRows.join("")], DAILYORBS_TO_ASCII);
    if (!DAILYORBS_NOTATION_RE.test(notation)) return null;

    const grid = formatDailyOrbsGrid(notation);
    if (!grid) return null;

    let orbs = 0;
    let mistakes = 0;
    let hasTrophy = false;
    for (const ch of notation) {
      if (ORB_ASCII_SET.has(ch)) orbs += 1;
      else if (HEART_ASCII_SET.has(ch)) mistakes += 1;
      else if (ch === "T") hasTrophy = true;
    }

    const won = hasTrophy || orbs >= 6;
    const puzzleNumber = getPuzzleNumberForDate(DAILYORBS_EPOCH, puzzleDate);

    const base: NotationEncodeInput = {
      gameSlug: "dailyorbs",
      puzzleNumber,
      puzzleDate,
      score: mistakes,
      maxScore: 12,
      won,
      summaryLabel: summarizeDailyOrbs(won, mistakes, orbs),
      grid,
      metadata: { orbs, mistakes },
    };

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
