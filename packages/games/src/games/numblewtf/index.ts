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

// _app-d384295da368b162.js module 9370: launchDate "2022-02-14" (#1), epoch #0 = 2022-02-13
const NUMBLEWTF_EPOCH = "2022-02-13";

const HEADER_RE = /^Numble\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const SOLVED_RE = /^SOLVED:\s*(✅|❌)\s*$/imu;
const USED_RE = /^Numbers\s+used:\s*(\d+)\s*\/\s*(\d+)\s*$/im;
const ANSWER_RE = /^Final\s+answer:\s*(-?\d+(?:\.\d+)?)\s*$/im;
const DURATION_RE = /^(?:(\d+)h\s+)?(?:(\d+)m\s+)?(\d+)?\.(\d{1,3})s$/im;
const NOTATION_RE = /^nw([01]):(\d+)-(\d+):(-?\d+(?:\.\d+)?)(?::(\d+))?$/;

function formatDurationMs(ms: number): string {
  const millis = Math.floor(ms % 1000);
  let totalSec = Math.floor(ms / 1000);
  let mins = Math.floor(totalSec / 60);
  const hours = Math.floor(mins / 60);
  totalSec %= 60;
  mins %= 60;
  const h = hours ? `${hours}h ` : "";
  const m = mins ? `${mins}m ` : "";
  const s = totalSec ? `${totalSec}` : "";
  return `${h}${m}${s}.${millis}s`;
}

function summarize(won: boolean, used: number, total: number): string {
  return won ? `${used}/${total} numbers` : "X";
}

export const numblewtfGame: GameDefinition = {
  slug: "numblewtf",
  name: "Numble.wtf",
  url: "https://numble.wtf/",
  accentColor: "#10b981",
  icon: "🧮",
  description:
    "Combine a set of six starting numbers with arithmetic operations to hit the daily target.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: NUMBLEWTF_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const used = typeof parsed.metadata?.used === "number" ? parsed.metadata.used : parsed.score;
    const total = typeof parsed.metadata?.total === "number" ? parsed.metadata.total : 6;
    const finalAnswer = parsed.metadata?.finalAnswer ?? 0;
    const durationMs = parsed.metadata?.durationMs;
    const tail = typeof durationMs === "number" && durationMs >= 0 ? `:${Math.round(durationMs)}` : "";
    return `nw${parsed.won ? "1" : "0"}:${used}-${total}:${finalAnswer}${tail}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] === "1";
    const used = Number.parseInt(m[2]!, 10);
    const total = Number.parseInt(m[3]!, 10);
    const finalAnswer = Number(m[4]!);
    const durationMs = m[5] !== undefined ? Number.parseInt(m[5], 10) : undefined;
    const grid = [
      `SOLVED: ${won ? "✅" : "❌"}`,
      `Numbers used: ${used}/${total}`,
      `Final answer: ${finalAnswer}`,
    ];
    if (durationMs !== undefined) grid.push(formatDurationMs(durationMs));
    return {
      summaryLabel: summarize(won, used, total),
      grid,
      metadata: {
        used,
        total,
        finalAnswer,
        ...(durationMs !== undefined ? { durationMs } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (/^Bonus\s+Numble\s+#/im.test(text)) return null;
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const hIdx = lines.findIndex((l) => HEADER_RE.test(l));
    if (hIdx === -1) return null;
    const hm = lines[hIdx]!.match(HEADER_RE)!;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const sm = lines[hIdx + 1]?.match(SOLVED_RE);
    if (!sm) return null;
    const won = sm[1] === "✅";

    const um = text.match(USED_RE);
    const am = text.match(ANSWER_RE);
    if (!um || !am) return null;
    const used = Number.parseInt(um[1]!, 10);
    const total = Number.parseInt(um[2]!, 10);
    const finalAnswer = Number(am[1]!);
    if (!Number.isFinite(used) || !Number.isFinite(total) || total <= 0 || !Number.isFinite(finalAnswer)) {
      return null;
    }

    let durationMs: number | undefined;
    let durationLine: string | undefined;
    for (const line of lines.slice(hIdx + 2)) {
      const dm = line.match(DURATION_RE);
      if (dm) {
        const h = dm[1] ? Number.parseInt(dm[1], 10) : 0;
        const m = dm[2] ? Number.parseInt(dm[2], 10) : 0;
        const s = dm[3] ? Number.parseInt(dm[3], 10) : 0;
        const ms = Number.parseInt(dm[4]!, 10);
        durationMs = ((h * 60 + m) * 60 + s) * 1000 + ms;
        durationLine = line;
        break;
      }
    }

    const grid = [
      `SOLVED: ${won ? "✅" : "❌"}`,
      `Numbers used: ${used}/${total}`,
      `Final answer: ${finalAnswer}`,
    ];
    if (durationLine) grid.push(durationLine);

    const score = won ? used : total + 1;
    const base: NotationEncodeInput = {
      gameSlug: "numblewtf",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(NUMBLEWTF_EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: summarize(won, used, total),
      grid,
      metadata: {
        used,
        total,
        finalAnswer,
        ...(durationMs !== undefined ? { durationMs } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
