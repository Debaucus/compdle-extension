import { normalizeShareText } from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const HEADER_RE = /^Packle\s+(\d{1,2})\/(\d{1,2})\s+((?:⬇️?|⬆️?|🎉)+)(\s*❌)?\s*$/imu;
const NOTATION_RE = /^pk(\d{1,2}|X):([HLW]+)$/;

function tokenizeEmojis(raw: string): string[] {
  return [...raw.matchAll(/⬇️?|⬆️?|🎉/gu)].map((m) =>
    m[0].startsWith("⬇") ? "H" : m[0].startsWith("⬆") ? "L" : "W",
  );
}

function asciiToEmoji(ascii: string): string {
  return [...ascii].map((ch) => (ch === "H" ? "⬇️" : ch === "L" ? "⬆️" : "🎉")).join("");
}

function resolveSlashDate(monthStr: string, dayStr: string, fallbackDate?: string): string | null {
  const m = Number.parseInt(monthStr, 10);
  const d = Number.parseInt(dayStr, 10);
  if (!Number.isFinite(m) || !Number.isFinite(d) || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const refIso = fallbackDate && /^\d{4}-\d{2}-\d{2}$/.test(fallbackDate)
    ? fallbackDate
    : new Date().toISOString().slice(0, 10);
  const [refY, refM, refD] = refIso.split("-").map(Number);
  if (!refY || !refM || !refD) return null;
  let year = refY;
  if (m > refM || (m === refM && d > refD)) year -= 1;
  return `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export const packleGame: GameDefinition = {
  slug: "packle",
  name: "Packle",
  url: "https://packle.top/",
  accentColor: "#d97706",
  icon: "📦",
  description:
    "Pack items efficiently and guess the daily container capacity using higher/lower directional clues.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: "2026-08-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const raw = (parsed.grid[0] ?? "").replace(/❌/gu, "").trim();
    const tokens = tokenizeEmojis(raw).join("");
    if (!tokens) return "";
    const tag = parsed.won ? String(Math.round(parsed.score)) : "X";
    return `pk${tag}:${tokens}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] !== "X";
    const row = `${asciiToEmoji(m[2]!)}${won ? "" : " ❌"}`;
    const count = m[2]!.length;
    return {
      summaryLabel: won ? `${count} ${count === 1 ? "guess" : "guesses"}` : "X",
      grid: [row],
      metadata: { won, guesses: count },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const m = text.match(HEADER_RE);
    if (!m) return null;
    const puzzleDate = resolveSlashDate(m[1]!, m[2]!, options?.fallbackDate);
    if (!puzzleDate) return null;
    const tokens = tokenizeEmojis(m[3]!);
    if (tokens.length === 0) return null;
    const lost = Boolean(m[4]);
    const won = !lost && tokens.includes("W");
    const count = tokens.length;
    const score = won ? count : count + 1;
    const ascii = tokens.join("");
    const canonicalRow = `${asciiToEmoji(ascii)}${won ? "" : " ❌"}`;

    const base: NotationEncodeInput = {
      gameSlug: "packle",
      puzzleNumber: Number.parseInt(puzzleDate.replace(/-/g, ""), 10),
      puzzleDate,
      score,
      maxScore: 6,
      won,
      summaryLabel: won ? `${count} ${count === 1 ? "guess" : "guesses"}` : "X",
      grid: [canonicalRow],
      metadata: { won, guesses: count },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
