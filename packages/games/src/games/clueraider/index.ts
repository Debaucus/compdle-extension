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

// assets/index-b84a9501.js: day-of-year + 1 => puzzle #0 epoch is 2025-12-30
const CLUE_RAIDER_EPOCH = "2025-12-30";

const HEADER_RE = /^Clue\s+Raider\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+solved\s*$/im;
const RELIC_RE = /^Relic\s+recovered\s*:\s*(.+?)\s*$/im;
const TIME_RE = /⏱\s*(\d+:\d{2}(?::\d{2})?)/u;
const PODIUM_RE = /(?:🥇\s*1st|🥈\s*2nd|🥉\s*3rd)/u;
const DOTS_RE = /((?:🟢|🔴)+)/u;
const NOTATION_RE = /^cr(\d{1,5}):(?:p([1-3])|(\d{1,2})g(\d{1,2})r)$/;

function formatGridLine(seconds: number, podium: number | null, greens: number, reds: number): string {
  const timeStr = formatDurationSeconds(seconds);
  if (podium === 1) return `🥇 1st · ⏱ ${timeStr}`;
  if (podium === 2) return `🥈 2nd · ⏱ ${timeStr}`;
  if (podium === 3) return `🥉 3rd · ⏱ ${timeStr}`;
  const dots = `${"🟢".repeat(greens)}${"🔴".repeat(reds)}` || "-";
  return `${dots} · ⏱ ${timeStr}`;
}

export const clueraiderGame: GameDefinition = {
  slug: "clueraider",
  name: "Clue Raider",
  url: "https://clueraider.com/",
  accentColor: "#b45309",
  icon: "🗝️",
  description:
    "Solve daily archaeological grid-deduction mysteries to recover hidden relics in the fastest time.",
  direction: "lower_better",
  maxScore: 3600,
  epochDate: CLUE_RAIDER_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const seconds = Math.max(0, Math.min(99999, Math.round(parsed.score)));
    const podium = typeof parsed.metadata?.podium === "number" ? parsed.metadata.podium : null;
    if (podium && podium >= 1 && podium <= 3) return `cr${seconds}:p${podium}`;
    const greens = Math.max(0, Math.min(99, Math.round(Number(parsed.metadata?.greens ?? 0))));
    const reds = Math.max(0, Math.min(99, Math.round(Number(parsed.metadata?.reds ?? 0))));
    return `cr${seconds}:${greens}g${reds}r`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const seconds = Number.parseInt(m[1]!, 10);
    const podium = m[2] ? Number.parseInt(m[2], 10) : null;
    const greens = m[3] ? Number.parseInt(m[3], 10) : 0;
    const reds = m[4] ? Number.parseInt(m[4], 10) : 0;
    return {
      summaryLabel: formatDurationSeconds(seconds),
      grid: [formatGridLine(seconds, podium, greens, reds)],
      metadata: { seconds, podium, greens, reds },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const tm = text.match(TIME_RE);
    if (!hm || !tm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    const seconds = parseDurationSeconds(tm[1]!);
    if (seconds === null || seconds < 0) return null;

    const rm = text.match(RELIC_RE);
    const relic = rm ? rm[1]!.trim() : "";

    let podium: number | null = null;
    let greens = 0;
    let reds = 0;
    const pm = text.match(PODIUM_RE);
    if (pm) {
      if (pm[0].includes("1st")) podium = 1;
      else if (pm[0].includes("2nd")) podium = 2;
      else if (pm[0].includes("3rd")) podium = 3;
    } else {
      const dm = text.match(DOTS_RE);
      if (dm) {
        const chars = [...dm[1]!];
        greens = chars.filter((c) => c === "🟢").length;
        reds = chars.filter((c) => c === "🔴").length;
      }
    }

    const base: NotationEncodeInput = {
      gameSlug: "clueraider",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(CLUE_RAIDER_EPOCH, puzzleNumber),
      score: seconds,
      maxScore: 3600,
      won: true,
      summaryLabel: formatDurationSeconds(seconds),
      grid: [formatGridLine(seconds, podium, greens, reds)],
      metadata: { seconds, podium, greens, reds, relic: relic || undefined },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, puzzleTitle: relic || undefined, notation, notationVersion: 1 };
  },
};
