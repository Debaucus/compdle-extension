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

const REGEXLE_EPOCH = "2024-01-01";

const HEADER_RE = /^regexle\.com\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s+x(\d+))?\s*$/im;
const TIME_RE = /^Time:\s*(\d+:\d{2}(?::\d{2})?)\s*$/im;
const HINTS_RE = /^Hints:\s*(\d+)\s*$/im;
const ROW_RE = /^((?:🟩|🟨|🟧|🟥|⬜|⬛)+)$/;
const NOTATION_RE = /^rx(\d{1,5})h(\d{1,3}):([GYORWK]+(?:\/[GYORWK]+)*)$/;

const EMOJI_TO_ASCII: Record<string, string> = {
  "🟩": "G", "🟨": "Y", "🟧": "O", "🟥": "R", "⬜": "W", "⬛": "K",
};
const ASCII_TO_EMOJI: Record<string, string> = {
  G: "🟩", Y: "🟨", O: "🟧", R: "🟥", W: "⬜", K: "⬛",
};

export const regexleGame: GameDefinition = {
  slug: "regexle",
  name: "Regexle",
  url: "https://regexle.com/",
  accentColor: "#10b981",
  icon: "🧩",
  description:
    "Solve a daily hexagonal regex crossword where every line matches its regular expression along three axes.",
  direction: "lower_better",
  maxScore: 3600,
  epochDate: REGEXLE_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const seconds = Math.max(0, Math.min(99999, Math.round(parsed.score)));
    const hints = Math.max(0, Math.min(999, Math.round(Number(parsed.metadata?.hints ?? 0))));
    const rows = (parsed.grid ?? []).map((r) =>
      [...r].map((c) => EMOJI_TO_ASCII[c] ?? "").join(""),
    );
    if (rows.length === 0 || rows.some((r) => !r)) return "";
    return `rx${seconds}h${hints}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const seconds = Number.parseInt(m[1]!, 10);
    const hints = Number.parseInt(m[2]!, 10);
    const grid = m[3]!.split("/").map((r) =>
      [...r].map((c) => ASCII_TO_EMOJI[c] ?? "").join(""),
    );
    const timeStr = formatDurationSeconds(seconds);
    return {
      summaryLabel: `${timeStr} (${hints} ${hints === 1 ? "hint" : "hints"})`,
      grid,
      metadata: { seconds, hints },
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
    const hintsMatch = text.match(HINTS_RE);
    const hints = hintsMatch ? Number.parseInt(hintsMatch[1]!, 10) : 0;

    const grid = text
      .split("\n")
      .map((l) => l.trim().replace(/\uFE0F/g, ""))
      .filter((l) => ROW_RE.test(l));
    if (grid.length === 0) return null;

    const timeStr = formatDurationSeconds(seconds);
    const base: NotationEncodeInput = {
      gameSlug: "regexle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(REGEXLE_EPOCH, puzzleNumber),
      score: seconds,
      maxScore: 3600,
      won: true,
      summaryLabel: `${timeStr} (${hints} ${hints === 1 ? "hint" : "hints"})`,
      grid,
      metadata: { seconds, hints },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
