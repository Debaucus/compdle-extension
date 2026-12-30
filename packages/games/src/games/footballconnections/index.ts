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

// startDate = 2024-11-19 (#1) -> epoch (#0) is 2024-11-18
const EPOCH = "2024-11-18";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(`^#?FootballConnections\\s+#?(${NUM})\\b`, "iu");
const ROW_RE = /^[🟩🟦🟪⬛]{4}$/u;
const NOTATION_RE = /^fcn([wx]):([GBPK]{4}(?:\/[GBPK]{4})*)$/;

const TO_ASCII: Record<string, string> = { "🟩": "G", "🟦": "B", "🟪": "P", "⬛": "K" };
const FROM_ASCII: Record<string, string> = { G: "🟩", B: "🟦", P: "🟪", K: "⬛" };

function isUniform(row: string): boolean {
  const ch = Array.from(row);
  return ch.length === 4 && ch.every((c) => c === ch[0]);
}

export const footballconnectionsGame: GameDefinition = {
  slug: "footballconnections",
  name: "Football Connections",
  url: "https://playfootball.games/football-connections/",
  accentColor: "#7e22ce",
  icon: "🔗",
  description:
    "Group 16 footballers into 4 hidden football categories before running out of lives.",
  direction: "lower_better",
  maxScore: 5,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = (parsed.grid ?? []).map((r) =>
      [...stripEmojiVariationSelectors(r)].map((ch) => TO_ASCII[ch] ?? "").join(""),
    );
    if (rows.length === 0 || rows.some((r) => r.length !== 4)) return "";
    return `fcn${parsed.won ? "w" : "x"}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] === "w";
    const grid = m[2]!.split("/").map((r) => [...r].map((ch) => FROM_ASCII[ch] ?? "⬛").join(""));
    const solved = grid.filter(isUniform).length;
    const mistakes = grid.length - solved;
    return {
      summaryLabel: won
        ? mistakes === 0
          ? "Perfect (0 mistakes)"
          : `${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"}`
        : `X (${solved}/4)`,
      grid,
      metadata: { mistakes, solvedCategories: solved },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;

    const grid = lines
      .slice(1)
      .map(stripEmojiVariationSelectors)
      .filter((l) => ROW_RE.test(l));
    if (grid.length === 0) return null;

    const solved = grid.filter(isUniform).length;
    const mistakes = grid.length - solved;
    const won = solved === 4 && mistakes <= 4;
    const base: NotationEncodeInput = {
      gameSlug: "footballconnections",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score: mistakes,
      maxScore: 5,
      won,
      summaryLabel: won
        ? mistakes === 0
          ? "Perfect (0 mistakes)"
          : `${mistakes} ${mistakes === 1 ? "mistake" : "mistakes"}`
        : `X (${solved}/4)`,
      grid,
      metadata: { mistakes, solvedCategories: solved },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
