import {
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseFormattedInt,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// startDate = 2023-01-20 (#1) -> epoch (#0) is 2023-01-19
const EPOCH = "2023-01-19";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(
  `^Football\\s+Wordle\\s+#?(${NUM})\\s+([1-6X])\\/6(\\*)?\\s*$`,
  "iu",
);
const ROW_RE = /^[🟢🟡🟠🔵⚪]{3,12}$/u;
const NOTATION_RE = /^fwd([1-6X])(\*?):([GYOBW]{3,12}(?:\/[GYOBW]{3,12})*)$/;

const TO_ASCII: Record<string, string> = {
  "🟢": "G",
  "🟡": "Y",
  "🟠": "O",
  "🔵": "B",
  "⚪": "W",
};
const FROM_ASCII: Record<string, string> = {
  G: "🟢",
  Y: "🟡",
  O: "🟠",
  B: "🔵",
  W: "⚪",
};

export const footballwordleGame: GameDefinition = {
  slug: "footballwordle",
  name: "Football Wordle",
  url: "https://playfootball.games/football-wordle/",
  accentColor: "#16a34a",
  icon: "🟢",
  description:
    "Guess the past or present footballer's surname in 6 tries with Wordle-style feedback.",
  direction: "lower_better",
  maxScore: 6,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const hard = parsed.metadata?.hardMode === true ? "*" : "";
    const out = parsed.won ? String(Math.round(parsed.score)) : "X";
    const rows = (parsed.grid ?? []).map((r) =>
      [...stripEmojiVariationSelectors(r)].map((ch) => TO_ASCII[ch] ?? "").join(""),
    );
    if (rows.length === 0 || rows.some((r) => r.length < 3)) return "";
    return `fwd${out}${hard}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const hardMode = m[2] === "*";
    const grid = m[3]!.split("/").map((r) => [...r].map((ch) => FROM_ASCII[ch] ?? "⚪").join(""));
    return {
      summaryLabel: `${m[1]}/6${hardMode ? "*" : ""}`,
      grid,
      metadata: { hardMode },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const rawAttempts = hm[2]!.toUpperCase();
    const hardMode = hm[3] === "*";
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    const grid = lines
      .slice(1)
      .map(stripEmojiVariationSelectors)
      .filter((l) => ROW_RE.test(l));
    if (grid.length === 0) return null;

    const won = rawAttempts !== "X";
    const score = won ? Number.parseInt(rawAttempts, 10) : 7;
    const base: NotationEncodeInput = {
      gameSlug: "footballwordle",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: 6,
      won,
      summaryLabel: `${rawAttempts}/6${hardMode ? "*" : ""}`,
      grid,
      metadata: { hardMode },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
