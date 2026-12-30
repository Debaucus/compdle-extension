import {
  normalizeShareText,
  parseDateFromText,
} from "../../normalize.js";
import type {
  ComparableScore,
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const ROYALEDLE_EPOCH = "2024-01-01";

const HEADER_RE = /^My\s+#Royaledle\s+results\s+for\s+today:/im;
const MODE_LINE_RE =
  /^(Classic|Pixel|Emoji|Description)\s+mode:\s*(\d+)\s+tr(?:y|ies)\s*(🎯|😎|👌|🔥|❌)\s*$/im;
const NOTATION_RE =
  /^ryd([0-4])\/4:c(\d+)([wx])p(\d+)([wx])e(\d+)([wx])d(\d+)([wx])$/;

interface ModeResult {
  key: "c" | "p" | "e" | "d";
  label: "Classic" | "Pixel" | "Emoji" | "Description";
  tries: number;
  completed: boolean;
}

const MODE_ORDER: ReadonlyArray<{
  key: ModeResult["key"];
  label: ModeResult["label"];
}> = [
  { key: "c", label: "Classic" },
  { key: "p", label: "Pixel" },
  { key: "e", label: "Emoji" },
  { key: "d", label: "Description" },
];

export function royaledleEmoji(tries: number, completed: boolean): string {
  if (!completed) return "❌";
  if (tries === 1) return "🎯";
  if (tries === 2) return "😎";
  if (tries === 3) return "👌";
  return "🔥";
}

function formatModeLine(m: ModeResult): string {
  const unit = m.tries === 1 ? "try" : "tries";
  return `${m.label} mode: ${m.tries} ${unit} ${royaledleEmoji(m.tries, m.completed)}`;
}

function extractTotalCompletedTries(entry: ComparableScore): number {
  const m = entry.notation?.match(NOTATION_RE);
  if (!m) return Number.POSITIVE_INFINITY;
  let total = 0;
  for (let i = 0; i < 4; i++) {
    const tries = Number.parseInt(m[2 + i * 2]!, 10);
    const completed = m[3 + i * 2] === "w";
    if (completed) total += tries;
  }
  return total;
}

function summarize(completed: number, totalTries: number): string {
  const unit = totalTries === 1 ? "try" : "tries";
  return `${completed}/4 (${totalTries} ${unit})`;
}

export const royaledleGame: GameDefinition = {
  slug: "royaledle",
  name: "Royaledle",
  url: "https://royaledle.com/",
  accentColor: "#3b82f6",
  icon: "👑",
  description:
    "Guess the daily Clash Royale card across Classic, Pixel, Emoji, and Description modes.",
  direction: "higher_better",
  maxScore: 4,
  epochDate: ROYALEDLE_EPOCH,
  notationVersion: 1,
  compareScores(a, b) {
    if (a.score !== b.score) return b.score - a.score;
    return extractTotalCompletedTries(a) - extractTotalCompletedTries(b);
  },
  encodeNotation(parsed: NotationEncodeInput): string {
    const modes = parsed.metadata?.modes as ModeResult[] | undefined;
    if (!Array.isArray(modes) || modes.length !== 4) return "";
    const byKey = new Map(modes.map((m) => [m.key, m]));
    let completed = 0;
    const parts: string[] = [];
    for (const def of MODE_ORDER) {
      const m = byKey.get(def.key);
      if (!m) return "";
      const tries = Math.max(0, Math.round(m.tries));
      if (m.completed) completed += 1;
      parts.push(`${def.key}${tries}${m.completed ? "w" : "x"}`);
    }
    return `ryd${completed}/4:${parts.join("")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const headerCompleted = Number.parseInt(m[1]!, 10);
    const modes: ModeResult[] = [];
    let completed = 0;
    let totalTries = 0;
    for (let i = 0; i < MODE_ORDER.length; i++) {
      const def = MODE_ORDER[i]!;
      const tries = Number.parseInt(m[2 + i * 2]!, 10);
      const isDone = m[3 + i * 2] === "w";
      if (isDone) {
        completed += 1;
        totalTries += tries;
      }
      modes.push({ key: def.key, label: def.label, tries, completed: isDone });
    }
    if (completed !== headerCompleted) return null;
    return {
      summaryLabel: summarize(completed, totalTries),
      grid: modes.map(formatModeLine),
      metadata: { modes, completed, totalTries },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!HEADER_RE.test(text)) return null;

    const map = new Map<ModeResult["label"], ModeResult>();
    for (const line of text.split("\n")) {
      const lm = line.trim().match(MODE_LINE_RE);
      if (!lm) continue;
      const labelRaw = lm[1]!.toLowerCase();
      const def = MODE_ORDER.find((d) => d.label.toLowerCase() === labelRaw);
      if (!def) continue;
      const tries = Number.parseInt(lm[2]!, 10);
      const completed = lm[3] !== "❌";
      map.set(def.label, { key: def.key, label: def.label, tries, completed });
    }
    if (map.size !== 4) return null;

    const modes = MODE_ORDER.map((d) => map.get(d.label)!);
    const completed = modes.filter((m) => m.completed).length;
    const totalTries = modes
      .filter((m) => m.completed)
      .reduce((acc, m) => acc + m.tries, 0);

    const puzzleDate =
      parseDateFromText(text) ??
      options?.fallbackDate ??
      new Date().toISOString().slice(0, 10);
    const puzzleNumber = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);

    const base: NotationEncodeInput = {
      gameSlug: "royaledle",
      puzzleNumber,
      puzzleDate,
      score: completed,
      maxScore: 4,
      won: completed > 0,
      summaryLabel: summarize(completed, totalTries),
      grid: modes.map(formatModeLine),
      metadata: { modes, completed, totalTries },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
