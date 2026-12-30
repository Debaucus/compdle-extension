import {
  formatDurationSeconds,
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseDurationSeconds,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// CraftConnections #1 launched on 2025-11-06
const CRAFT_CONNECTIONS_EPOCH = "2025-11-05";

const HEADER_RE = /^CraftConnections(?:\s*⛏️?)?\s*$/imu;
const PUZZLE_RE = /^Puzzle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const ROW_RE = /^[🟨🟩🟦🟪]{4}$/u;
const TIME_RE = /^⏱️?\s*(\d+:\d{2}(?::\d{2})?)\s*$/imu;
const NOTATION_RE = /^ccn(?:t(\d+):)?([YGBP]{4}(?:\/[YGBP]{4})*)$/;

const TO_ASCII: Record<string, string> = {
  "🟨": "Y",
  "🟩": "G",
  "🟦": "B",
  "🟪": "P",
};

const FROM_ASCII: Record<string, string> = {
  Y: "🟨",
  G: "🟩",
  B: "🟦",
  P: "🟪",
};

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => TO_ASCII[ch] ?? "")
    .join("");
}

function asciiToRow(code: string): string {
  return [...code].map((ch) => FROM_ASCII[ch] ?? "🟨").join("");
}

function isUniformAscii(row: string): boolean {
  return row.length === 4 && row[0] === row[1] && row[1] === row[2] && row[2] === row[3];
}

function summarize(
  won: boolean,
  mistakes: number,
  solvedCategories: number,
): string {
  if (!won) return `X (${solvedCategories}/4)`;
  if (mistakes === 0) return "Perfect (0 mistakes)";
  return `${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"}`;
}

export const craftconnectionsGame: GameDefinition = {
  slug: "craftconnections",
  name: "Craft Connections",
  url: "https://craftconnections.net/",
  accentColor: "#16a34a",
  icon: "⛏️",
  description:
    "Group 16 Minecraft items, mobs, and terms into four hidden categories with at most four mistakes.",
  direction: "lower_better",
  maxScore: 4,
  epochDate: CRAFT_CONNECTIONS_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = (parsed.grid ?? []).map(rowToAscii);
    if (rows.length === 0 || rows.some((r) => r.length !== 4)) return "";
    const secs = Number(parsed.metadata?.seconds);
    const timePart =
      Number.isFinite(secs) && secs >= 0 ? `t${Math.round(secs)}:` : "";
    return `ccn${timePart}${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const seconds = m[1] !== undefined ? Number.parseInt(m[1], 10) : undefined;
    const rows = m[2]!.split("/");
    const solvedCategories = rows.filter(isUniformAscii).length;
    const mistakes = rows.length - solvedCategories;
    const won = solvedCategories === 4 && mistakes <= 3;
    return {
      summaryLabel: summarize(won, mistakes, solvedCategories),
      grid: rows.map(asciiToRow),
      metadata: {
        won,
        mistakes,
        solvedCategories,
        ...(seconds !== undefined ? { seconds } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!HEADER_RE.test(text)) return null;
    const pm = text.match(PUZZLE_RE);
    if (!pm) return null;

    const puzzleNumber = parseFormattedInt(pm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    const rawRows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (rawRows.length === 0) return null;

    const asciiRows = rawRows.map(rowToAscii);
    const solvedCategories = asciiRows.filter(isUniformAscii).length;
    const mistakes = asciiRows.length - solvedCategories;
    const won = solvedCategories === 4 && mistakes <= 3;
    const tm = text.match(TIME_RE);
    const seconds = tm ? parseDurationSeconds(tm[1]!) ?? undefined : undefined;

    const base: NotationEncodeInput = {
      gameSlug: "craftconnections",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(
        CRAFT_CONNECTIONS_EPOCH,
        puzzleNumber,
      ),
      score: won ? mistakes : 4,
      maxScore: 4,
      won,
      summaryLabel: summarize(won, mistakes, solvedCategories),
      grid: asciiRows.map(asciiToRow),
      metadata: {
        won,
        mistakes,
        solvedCategories,
        ...(seconds !== undefined ? { seconds } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};

export { formatDurationSeconds };
