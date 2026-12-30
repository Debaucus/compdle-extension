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

// startDate = 2026-11-07 (#1) -> epoch (#0) is 2026-11-06
const EPOCH = "2026-11-06";
const HEADER_RE = /^#?MineGames\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+(😎|😵)/iu;
const ROW_RE = /^(?:🟩|😡|💥|💣|⬜){2,8}$/u;
const NOTATION_RE = /^mg([wx]):([GAMBW]{2,8}(?:\/[GAMBW]{2,8})*)$/;

const TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "😡": "A",
  "💥": "M",
  "💣": "B",
  "⬜": "W",
};
const FROM_ASCII: Record<string, string> = {
  G: "🟩",
  A: "😡",
  M: "💥",
  B: "💣",
  W: "⬜",
};

export const minegamesGame: GameDefinition = {
  slug: "minegames",
  name: "Mine Games",
  url: "https://playfootball.games/mine-games/",
  accentColor: "#ef4444",
  icon: "💣",
  description:
    "Pick the correct footballers matching the daily category while avoiding the hidden mines.",
  direction: "higher_better",
  maxScore: 10,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const rows = (parsed.grid ?? []).map((row) =>
      [...stripEmojiVariationSelectors(row)].map((ch) => TO_ASCII[ch] ?? "").join(""),
    );
    if (rows.length === 0 || rows.some((r) => r.length < 2)) return "";
    return `mg${parsed.won ? "w" : "x"}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] === "w";
    const rows = m[2]!.split("/");
    const cleared = (m[2]!.match(/G/g) ?? []).length;
    const grid = rows.map((r) => [...r].map((ch) => FROM_ASCII[ch] ?? "⬜").join(""));
    return {
      summaryLabel: won ? `${cleared} cleared 😎` : `${cleared} cleared 😵`,
      grid,
      metadata: { won, cleared },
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

    const won = hm[2] === "😎";
    const grid = lines
      .slice(1)
      .map(stripEmojiVariationSelectors)
      .filter((l) => ROW_RE.test(l));
    if (grid.length === 0) return null;

    const cleared = (grid.join("").match(/🟩/g) ?? []).length;
    const base: NotationEncodeInput = {
      gameSlug: "minegames",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score: cleared,
      maxScore: Math.max(10, cleared),
      won,
      summaryLabel: won ? `${cleared} cleared 😎` : `${cleared} cleared 😵`,
      grid,
      metadata: { won, cleared },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
