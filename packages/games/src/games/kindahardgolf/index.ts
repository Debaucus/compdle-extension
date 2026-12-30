import {
  getPuzzleDateFromEpoch,
  getPuzzleNumberForDate,
  normalizeShareText,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const KHG_REJECT_RE = /Custom\s+Map/i;
const KHG_HEADER_RE =
  /^(🔥\s*)?(?:kindahard\.golf|Kinda\s+Hard\s+Golf)(?:\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+)))?(?:\s*🔥)?$/i;
const KHG_STROKES_RE = /📝\s*(\d{1,4})\b/u;
const KHG_CHECKPOINT_RE = /^(\d+)\.\s*(?:⛳|🏌️|🏌)\s*(\d{1,3}|-)$/u;
const KHG_NOTATION_RE =
  /^s(\d{1,4})(!?):((?:\d{1,3}|-)(?:,(?:\d{1,3}|-)){0,19})$/;

const KHG_EPOCH = "2025-04-02";

function formatKhgSummary(strokes: number, won: boolean): string {
  if (!won) return `DNF (${strokes})`;
  return strokes === 1 ? "1 stroke" : `${strokes} strokes`;
}

function formatCheckpointGrid(vals: readonly string[]): string[] {
  const total = vals.length;
  return vals.map((val, idx) => {
    const c = total - idx - 1;
    return `${c}.${c === 0 ? "🏌️" : "⛳"} ${val}`;
  });
}

export const kindahardgolfGame: GameDefinition = {
  slug: "kindahardgolf",
  name: "Kinda Hard Golf",
  url: "https://kindahardgolf.com/",
  accentColor: "#22c55e",
  icon: "⛳",
  description:
    "Reach the flag on each daily trick golf course in as few strokes as possible.",
  direction: "lower_better",
  maxScore: 100,
  epochDate: KHG_EPOCH,
  resetUtcHour: 4,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const vals: string[] = [];
    for (const line of parsed.grid) {
      const m = line.trim().match(KHG_CHECKPOINT_RE);
      if (!m) return "";
      vals.push(m[2]!);
    }
    if (vals.length === 0 || vals.length > 20) return "";
    const strokes = Math.max(1, Math.min(999, Math.round(parsed.score)));
    const bang = parsed.metadata?.infuriating === true ? "!" : "";
    return `s${strokes}${bang}:${vals.join(",")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(KHG_NOTATION_RE);
    if (!match) return null;

    const strokes = Number.parseInt(match[1]!, 10);
    if (strokes < 1 || strokes > 999) return null;

    const infuriating = match[2] === "!";
    const vals = match[3]!.split(",");
    if (vals.length === 0 || vals.length > 20) return null;

    const won = !vals.includes("-");
    const metadata: Record<string, string | number | boolean> = {
      strokes,
      ...(infuriating ? { infuriating: true } : {}),
    };

    return {
      summaryLabel: formatKhgSummary(strokes, won),
      grid: formatCheckpointGrid(vals),
      metadata,
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (KHG_REJECT_RE.test(text)) return null;

    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let headerLine: string | null = null;
    let rawPuzzleNum: string | undefined;
    for (const line of lines) {
      if (/^https?:\/\//i.test(line)) continue;
      const hm = line.match(KHG_HEADER_RE);
      if (hm) {
        headerLine = line;
        rawPuzzleNum = hm[2];
        break;
      }
    }
    if (!headerLine) return null;

    const strokesMatch = text.match(KHG_STROKES_RE);
    if (!strokesMatch) return null;
    const strokes = Number.parseInt(strokesMatch[1]!, 10);
    if (strokes < 1 || strokes > 999) return null;

    const checkpointVals: string[] = [];
    const canonicalGrid: string[] = [];
    for (const line of lines) {
      const cm = line.match(KHG_CHECKPOINT_RE);
      if (!cm) continue;
      const idx = Number.parseInt(cm[1]!, 10);
      const val = cm[2]!;
      checkpointVals.push(val);
      canonicalGrid.push(`${idx}.${idx === 0 ? "🏌️" : "⛳"} ${val}`);
    }
    if (checkpointVals.length === 0 || checkpointVals.length > 20) return null;

    const infuriating = headerLine.includes("🔥");
    const won = !checkpointVals.includes("-");

    let puzzleNumber: number;
    let puzzleDate: string;
    if (rawPuzzleNum) {
      puzzleNumber = parseFormattedInt(rawPuzzleNum);
      if (puzzleNumber <= 0) return null;
      puzzleDate = getPuzzleDateFromEpoch(KHG_EPOCH, puzzleNumber);
    } else {
      puzzleDate =
        options?.fallbackDate ?? new Date().toISOString().slice(0, 10);
      puzzleNumber = getPuzzleNumberForDate(KHG_EPOCH, puzzleDate);
    }

    const metadata: Record<string, string | number | boolean> = {
      strokes,
      ...(infuriating ? { infuriating: true } : {}),
    };

    const base: NotationEncodeInput = {
      gameSlug: "kindahardgolf",
      puzzleNumber,
      puzzleDate,
      score: strokes,
      maxScore: 100,
      won,
      summaryLabel: formatKhgSummary(strokes, won),
      grid: canonicalGrid,
      metadata,
    };

    const notation = this.encodeNotation(base);
    if (!KHG_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
