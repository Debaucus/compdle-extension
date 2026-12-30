import {
  getPuzzleNumberForDate,
  normalizeShareText,
  parseLocalizedMonthNumber,
} from "../../normalize.js";
import type {
  ComparableScore,
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const DAYBRIX_EPOCH = "2023-04-01";

const DAYBRIX_WIN_RE =
  /#DayBrix\s+for\s+([^,\n]+),\s*(\d{1,2})\s+([\p{L}\p{M}]+)\.?\s+(\d{4}):\s*🌟?\s*100%\s+in\s+(\d{1,4}(?:[.,]\d)?)\s+seconds?\b/iu;
const DAYBRIX_LOSS_RE =
  /#DayBrix\s+for\s+([^,\n]+),\s*(\d{1,2})\s+([\p{L}\p{M}]+)\.?\s+(\d{4}):\s*(\d{1,3})%\s+complete\b/iu;
const DAYBRIX_ARCADE_RE = /#DayBrix\s+Arcade\s+Mode\b/i;
const DAYBRIX_NOTATION_RE = /^db(w(\d{1,5})|l(\d{1,2}))$/;

const MONTHS: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

const DAY_NAMES = [
  "Sloth Sunday",
  "Blue Monday",
  "Top-Heavy Tuesday",
  "Wavy Wednesday",
  "Thor’s Day",
  "Faster Friday",
  "Savage Saturday",
];

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function parseBritishDate(
  dayStr: string,
  monthStr: string,
  yearStr: string,
): string | null {
  const day = Number.parseInt(dayStr, 10);
  const monthNum = parseLocalizedMonthNumber(monthStr);
  const month = monthNum ? String(monthNum).padStart(2, "0") : undefined;
  const year = Number.parseInt(yearStr, 10);
  if (!month || !Number.isFinite(day) || !Number.isFinite(year)) return null;
  if (day < 1 || day > 31 || year < 2023) return null;
  const iso = `${year}-${month}-${String(day).padStart(2, "0")}`;
  const dt = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime()) || dt.toISOString().slice(0, 10) !== iso) {
    return null;
  }
  return iso;
}

export function formatDaybrixShareDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d!));
  const dayName = DAY_NAMES[dt.getUTCDay()] ?? "Daily";
  const monthName = SHORT_MONTHS[dt.getUTCMonth()] ?? "Jan";
  return `${dayName}, ${dt.getUTCDate()} ${monthName} ${dt.getUTCFullYear()}`;
}

export const daybrixGame: GameDefinition = {
  slug: "daybrix",
  name: "DayBrix",
  url: "https://vole.wtf/daybrix/",
  accentColor: "#f59e0b",
  icon: "🧱",
  description:
    "Clear all the gold bricks in today's falling-blocks challenge as fast as you can.",
  direction: "lower_better",
  maxScore: 100,
  epochDate: DAYBRIX_EPOCH,
  notationVersion: 1,
  compareScores(a: ComparableScore, b: ComparableScore): number {
    if (a.won && b.won) return a.score - b.score;
    if (!a.won && !b.won) {
      const pctA =
        typeof a.notation === "string"
          ? (() => {
              const m = a.notation.match(/^dbl(\d{1,2})$/);
              return m ? Number.parseInt(m[1]!, 10) : a.score;
            })()
          : a.score;
      const pctB =
        typeof b.notation === "string"
          ? (() => {
              const m = b.notation.match(/^dbl(\d{1,2})$/);
              return m ? Number.parseInt(m[1]!, 10) : b.score;
            })()
          : b.score;
      return pctB - pctA;
    }
    return a.won ? -1 : 1;
  },
  encodeNotation(parsed: NotationEncodeInput): string {
    if (parsed.won) {
      const tenths = Math.round(parsed.score * 10);
      if (!Number.isFinite(tenths) || tenths < 1 || tenths > 99999) return "";
      return `dbw${tenths}`;
    }
    const pct = Math.max(
      0,
      Math.min(
        99,
        Math.round(
          typeof parsed.metadata?.percent === "number"
            ? parsed.metadata.percent
            : parsed.score,
        ),
      ),
    );
    return `dbl${pct}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(DAYBRIX_NOTATION_RE);
    if (!match) return null;

    if (match[2] !== undefined) {
      const tenths = Number.parseInt(match[2], 10);
      if (!Number.isFinite(tenths) || tenths < 1 || tenths > 99999) return null;
      const seconds = Number((tenths / 10).toFixed(1));
      return {
        summaryLabel: `100% in ${seconds.toFixed(1)}s`,
        grid: [`🌟 100% in ${seconds.toFixed(1)} seconds`],
        metadata: { won: true, seconds, percent: 100 },
      };
    }

    const pct = Number.parseInt(match[3]!, 10);
    if (!Number.isFinite(pct) || pct < 0 || pct > 99) return null;
    return {
      summaryLabel: `${pct}%`,
      grid: [`${pct}% complete`],
      metadata: { won: false, percent: pct },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!text || DAYBRIX_ARCADE_RE.test(text)) return null;

    const winMatch = text.match(DAYBRIX_WIN_RE);
    if (winMatch) {
      const dayLabel = winMatch[1]!.trim();
      const puzzleDate = parseBritishDate(winMatch[2]!, winMatch[3]!, winMatch[4]!);
      if (!puzzleDate) return null;
      const seconds = Number(Number.parseFloat(winMatch[5]!.replace(",", ".")).toFixed(1));
      if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 9999) return null;
      const puzzleNumber = getPuzzleNumberForDate(DAYBRIX_EPOCH, puzzleDate);
      const base: NotationEncodeInput = {
        gameSlug: "daybrix",
        puzzleNumber,
        puzzleDate,
        score: seconds,
        maxScore: 100,
        won: true,
        summaryLabel: `100% in ${seconds.toFixed(1)}s`,
        grid: [`🌟 100% in ${seconds.toFixed(1)} seconds`],
        metadata: { dayLabel, seconds, percent: 100 },
      };
      const notation = this.encodeNotation(base);
      if (!DAYBRIX_NOTATION_RE.test(notation)) return null;
      return {
        ...base,
        puzzleTitle: dayLabel,
        notation,
        notationVersion: 1,
      };
    }

    const lossMatch = text.match(DAYBRIX_LOSS_RE);
    if (lossMatch) {
      const dayLabel = lossMatch[1]!.trim();
      const puzzleDate = parseBritishDate(lossMatch[2]!, lossMatch[3]!, lossMatch[4]!);
      if (!puzzleDate) return null;
      const percent = Number.parseInt(lossMatch[5]!, 10);
      if (!Number.isFinite(percent) || percent < 0 || percent >= 100) return null;
      const puzzleNumber = getPuzzleNumberForDate(DAYBRIX_EPOCH, puzzleDate);
      const base: NotationEncodeInput = {
        gameSlug: "daybrix",
        puzzleNumber,
        puzzleDate,
        score: percent,
        maxScore: 100,
        won: false,
        summaryLabel: `${percent}%`,
        grid: [`${percent}% complete`],
        metadata: { dayLabel, percent },
      };
      const notation = this.encodeNotation(base);
      if (!DAYBRIX_NOTATION_RE.test(notation)) return null;
      return {
        ...base,
        puzzleTitle: dayLabel,
        notation,
        notationVersion: 1,
      };
    }

    return null;
  },
};
