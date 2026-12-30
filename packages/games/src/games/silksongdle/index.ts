import { normalizeShareText, parseDateFromText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

// Verified against live silksongdle.com bundle: ARCHIVE_START_DATE_KEY = "2025-11-01"
const SILKSONGDLE_EPOCH = "2025-11-01";

const WIN_MODE_RE =
  /^I\s+found\s+today['’]s\s+Silksongdle\s+(?:(character|enemy|tool)\s+in\s+(classic|hunter['’]s\s+journal|silhouette|tools|voice\s+lines)\s+mode|(location)(?:\s*\([^)]*\))?)\s+in\s+(\d+)\s+tr(?:y|ies)\.?$/im;
const GIVEUP_MODE_RE =
  /^I\s+gave\s+up\s+on\s+today['’]s\s+Silksongdle\s+(?:(character|enemy|tool)\s+in\s+(classic|hunter['’]s\s+journal|silhouette|tools|voice\s+lines)\s+mode|(location)(?:\s*\([^)]*\))?)\s+after\s+(\d+)\s+(?:guess(?:es)?|attempts?)\.?$/im;
const ROW_RE = /^[🟩🟧🟥⬜]{6}$/u;
const NOTATION_RE =
  /^ssd([cjstlv])(\d+)([wx])(?::([GORW]{6}(?:\/[GORW]{6})*))?$/;

const MODE_LABELS: Record<string, string> = {
  c: "classic",
  j: "hunter's journal",
  s: "silhouette",
  t: "tools",
  l: "location",
  v: "voice lines",
};

function modeToCode(raw: string): string {
  const lower = raw.toLowerCase().replace(/’/g, "'");
  if (lower.startsWith("classic")) return "c";
  if (lower.includes("journal")) return "j";
  if (lower.startsWith("silhouette")) return "s";
  if (lower.startsWith("tool")) return "t";
  if (lower.startsWith("location")) return "l";
  if (lower.includes("voice")) return "v";
  return "c";
}

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) => (ch === "🟩" ? "G" : ch === "🟧" ? "O" : ch === "🟥" ? "R" : "W"))
    .join("");
}

function asciiToRow(code: string): string {
  return [...code]
    .map((ch) => (ch === "G" ? "🟩" : ch === "O" ? "🟧" : ch === "R" ? "🟥" : "⬜"))
    .join("");
}

function formatSummary(tries: number, won: boolean, modeCode: string): string {
  const unit = won ? (tries === 1 ? "try" : "tries") : tries === 1 ? "guess" : "guesses";
  const label = MODE_LABELS[modeCode] ?? "classic";
  return won ? `${tries} ${unit} (${label})` : `Gave up after ${tries} ${unit} (${label})`;
}

export const silksongdleGame: GameDefinition = {
  slug: "silksongdle",
  name: "Silksongdle",
  url: "https://silksongdle.com/",
  accentColor: "#e11d48",
  icon: "🕷️",
  description:
    "Guess the daily Hollow Knight: Silksong character, enemy, tool, location, or voice line.",
  direction: "lower_better",
  maxScore: 20,
  epochDate: SILKSONGDLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const modeCode = String(parsed.metadata?.modeCode ?? "c");
    const tries = Math.max(0, Math.round(parsed.score));
    const flag = parsed.won ? "w" : "x";
    if (modeCode === "c" && parsed.grid && parsed.grid.length > 0) {
      const asciiRows = parsed.grid.map(rowToAscii);
      if (asciiRows.some((r) => r.length !== 6)) return "";
      return `ssd${modeCode}${tries}${flag}:${asciiRows.join("/")}`;
    }
    return `ssd${modeCode}${tries}${flag}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const modeCode = m[1]!;
    const tries = Number.parseInt(m[2]!, 10);
    const won = m[3] === "w";
    const grid = m[4] ? m[4].split("/").map(asciiToRow) : [];
    return {
      summaryLabel: formatSummary(tries, won, modeCode),
      grid,
      metadata: { modeCode, tries, won },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const wm = text.match(WIN_MODE_RE);
    const gm = !wm ? text.match(GIVEUP_MODE_RE) : null;
    const match = wm ?? gm;
    if (!match) return null;

    const won = Boolean(wm);
    const modeRaw = match[2] ?? match[3] ?? "classic";
    const modeCode = modeToCode(modeRaw);
    const tries = Number.parseInt(match[4]!, 10);
    if (!Number.isFinite(tries) || tries < 0) return null;

    const asciiRows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l))
      .map(rowToAscii);

    if (modeCode === "c" && asciiRows.length === 0) return null;

    const puzzleDate =
      parseDateFromText(text) ??
      options?.fallbackDate ??
      new Date().toISOString().slice(0, 10);
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);

    const base: NotationEncodeInput = {
      gameSlug: "silksongdle",
      puzzleNumber,
      puzzleDate,
      score: tries,
      maxScore: 20,
      won,
      ...(won ? {} : { gaveUp: true }),
      summaryLabel: formatSummary(tries, won, modeCode),
      grid: modeCode === "c" ? asciiRows.map(asciiToRow) : [],
      metadata: { modeCode, tries, won },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
