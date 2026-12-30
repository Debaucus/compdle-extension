import {
  formatDurationSeconds,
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

// assets/index-DZS5BvjS.js: y = 20716 -> #1 = 2026-09-20, epoch #0 = 2026-09-19
const MENTLE_EPOCH = "2026-09-19";

const HEADER_RE = /^Mentle\s+No\.\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s*[—–-]\s*(Honors))?\s*$/im;
const STAT_RE =
  /^(\d+):(\d{2})\s*[·•⋅\-–—]\s*([A-F][+-]?|—)\s*\((\d{1,3})%\)\s*$/im;
const ROW_RE = /^((?:🟪|⬜|🟥){5})\s*$/u;
const NOTATION_RE = /^mn(\d{1,3}):([A-FX][+-]?):(\d+):([PWR]{5}(?:\/[PWR]{5}){3})$/;

const EMOJI_TO_ASCII: Record<string, string> = { "🟪": "P", "⬜": "W", "🟥": "R" };
const ASCII_TO_EMOJI: Record<string, string> = { P: "🟪", W: "⬜", R: "🟥" };

function encodeLetter(letter: unknown): string {
  const s = typeof letter === "string" ? letter.trim() : "";
  if (/^[A-F][+-]?$/.test(s)) return s;
  return "X";
}

function decodeLetter(code: string): string {
  return code === "X" ? "-" : code;
}

export const mentleGame: GameDefinition = {
  slug: "mentle",
  name: "Mentle",
  url: "https://mentle.gg/",
  accentColor: "#9333ea",
  icon: "🧠",
  description:
    "Complete twenty daily mental math problems against the clock for a score, grade, and split grid.",
  direction: "higher_better",
  maxScore: 100,
  epochDate: MENTLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.max(0, Math.min(100, Math.round(parsed.score)));
    const letter = encodeLetter(parsed.metadata?.letter);
    const timeSec =
      typeof parsed.metadata?.timeSeconds === "number" &&
      Number.isFinite(parsed.metadata.timeSeconds) &&
      parsed.metadata.timeSeconds >= 0
        ? Math.round(parsed.metadata.timeSeconds)
        : 0;
    const rows = (parsed.grid ?? []).map((line) =>
      [...line].map((c) => EMOJI_TO_ASCII[c] ?? "").join(""),
    );
    if (rows.length !== 4 || rows.some((r) => r.length !== 5)) return "";
    return `mn${score}:${letter}:${timeSec}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const letter = decodeLetter(m[2]!);
    const timeSeconds = Number.parseInt(m[3]!, 10);
    const grid = m[4]!
      .split("/")
      .map((r) => [...r].map((c) => ASCII_TO_EMOJI[c] ?? "").join(""));
    return {
      summaryLabel: `${score}% · ${letter} (${formatDurationSeconds(timeSeconds)})`,
      grid,
      metadata: { score, letter, timeSeconds },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text
      .split("\n")
      .map((l) => l.trim().replace(/\uFE0F/g, ""))
      .filter(Boolean);
    const hIdx = lines.findIndex((l) => HEADER_RE.test(l));
    if (hIdx === -1) return null;
    const hm = lines[hIdx]!.match(HEADER_RE)!;
    // Skip Honors mode so it does not overwrite standard daily scores
    if (hm[2]) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const sm = lines[hIdx + 1]?.match(STAT_RE);
    if (!sm) return null;
    const timeSeconds =
      Number.parseInt(sm[1]!, 10) * 60 + Number.parseInt(sm[2]!, 10);
    const letter = sm[3]!;
    const score = Number.parseInt(sm[4]!, 10);
    if (!Number.isFinite(score) || score < 0 || score > 100) return null;

    const grid = lines.slice(hIdx + 2).filter((l) => ROW_RE.test(l));
    if (grid.length !== 4) return null;

    const base: NotationEncodeInput = {
      gameSlug: "mentle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(MENTLE_EPOCH, puzzleNumber),
      score,
      maxScore: 100,
      won: true,
      summaryLabel: `${score}% · ${letter} (${formatDurationSeconds(timeSeconds)})`,
      grid,
      metadata: { score, letter, timeSeconds },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
