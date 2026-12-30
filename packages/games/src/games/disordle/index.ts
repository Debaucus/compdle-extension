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

// disordle.com: dailyNumber = 236 on 2026-12-24 -> epoch #0 = 2026-05-02 (#1 = 2026-05-03)
const EPOCH = "2026-05-02";

const HEADER_RE = /^Disordle\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s+\[([A-Z]+)\])?\s*$/im;
const CLOSENESS_RE = /^🧠\s*(.+?)\s*\((\d{1,3})%\)\s*$/mu;
const GUESS_ROW_RE = /^(?:(\d+)\.\s*\S+|🔎)\s*(\d{1,3})%\s*$/u;
const NOTATION_RE = /^dsd(\d{1,3})(w|x):([gh]\d{1,3}(?:,[gh]\d{1,3})*)$/;

function emojiForPct(pct: number): string {
  if (pct >= 100) return "🎉";
  if (pct >= 80) return "🔥";
  if (pct >= 70) return "🥵";
  if (pct >= 60) return "🧐";
  if (pct >= 50) return "🤔";
  if (pct >= 40) return "🤨";
  if (pct >= 30) return "🥶";
  if (pct >= 10) return "❄️";
  return "💩";
}

function levelForPct(pct: number): string {
  if (pct >= 80) return "Hot";
  if (pct >= 60) return "Warm";
  if (pct >= 40) return "Cool";
  return "Cold";
}

export const disordleGame: GameDefinition = {
  slug: "disordle",
  name: "Disordle",
  url: "https://disordle.com/",
  accentColor: "#ef4444",
  icon: "🧠",
  description:
    "Diagnose the daily medical disorder using symptom clues and similarity percentages.",
  direction: "higher_better",
  maxScore: 100,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.min(100, Math.max(0, Math.round(parsed.score)));
    const flag = parsed.won ? "w" : "x";
    const entries = Array.isArray(parsed.metadata?.entries)
      ? (parsed.metadata.entries as Array<{ hint: boolean; pct: number }>)
      : [];
    const body = entries
      .map(
        (e) =>
          `${e.hint ? "h" : "g"}${Math.min(100, Math.max(0, Math.round(e.pct)))}`,
      )
      .join(",");
    if (!body) return "";
    return `dsd${score}${flag}:${body}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const won = m[2] === "w";
    const entries = m[3]!.split(",").map((tok) => ({
      hint: tok[0] === "h",
      pct: Number.parseInt(tok.slice(1), 10),
    }));
    let idx = 0;
    const rows = entries.map((e) => {
      if (e.hint) return `🔎 ${e.pct}%`;
      idx += 1;
      return `${idx}. ${emojiForPct(e.pct)} ${e.pct}%`;
    });
    return {
      summaryLabel: `${score}%`,
      grid: rows,
      metadata: { score, won, entries, level: levelForPct(score) },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const cm = text.match(CLOSENESS_RE);
    const entries: Array<{ hint: boolean; pct: number }> = [];
    for (const line of text.split("\n")) {
      const gm = line.trim().match(GUESS_ROW_RE);
      if (!gm) continue;
      const pct = Math.min(100, Math.max(0, Number.parseInt(gm[2]!, 10)));
      entries.push({ hint: !gm[1], pct });
    }
    if (entries.length === 0) return null;

    const won = entries.some((e) => !e.hint && e.pct >= 100);
    const score = cm
      ? Math.min(100, Math.max(0, Number.parseInt(cm[2]!, 10)))
      : Math.max(...entries.filter((e) => !e.hint).map((e) => e.pct), 0);

    let idx = 0;
    const grid = entries.map((e) => {
      if (e.hint) return `🔎 ${e.pct}%`;
      idx += 1;
      return `${idx}. ${emojiForPct(e.pct)} ${e.pct}%`;
    });

    const base: NotationEncodeInput = {
      gameSlug: "disordle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 100,
      won,
      summaryLabel: `${score}%`,
      grid,
      metadata: {
        score,
        won,
        entries,
        level: cm?.[1]?.trim() || levelForPct(score),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
