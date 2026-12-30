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

// startDate = 2023-09-11 (#1) -> epoch (#0) is 2023-09-10
const EPOCH = "2023-09-10";
const HEADER_RE =
  /^#?FootballBingo\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s+(\d{1,2})\/16\b/iu;
const BINGO_IN_RE = /^BINGO\s+in\s+((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/im;
const EFFICIENCY_RE = /^Efficiency:\s*(\d{1,3})%\s*$/im;
const ROW_RE = /^(?:🟩|🟨|🟥){4}$/u;
const NOTATION_RE = /^fbg(\d{1,2})(?:b(\d+))?(?:e(\d{1,3}))?:([GYR]{4}(?:\/[GYR]{4}){3})$/;

const TO_ASCII: Record<string, string> = { "🟩": "G", "🟨": "Y", "🟥": "R" };
const FROM_ASCII: Record<string, string> = { G: "🟩", Y: "🟨", R: "🟥" };

export const footballbingoGame: GameDefinition = {
  slug: "footballbingo",
  name: "Football Bingo",
  url: "https://playfootball.games/football-bingo/daily/",
  accentColor: "#15803d",
  icon: "🟩",
  description:
    "Fill a daily 4×4 football bingo card using as few random players as possible.",
  direction: "higher_better",
  maxScore: 16,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const found = Math.max(0, Math.min(16, Math.round(parsed.score)));
    const b =
      typeof parsed.metadata?.playersUsed === "number"
        ? `b${Math.max(1, Math.round(parsed.metadata.playersUsed))}`
        : "";
    const e =
      typeof parsed.metadata?.efficiency === "number"
        ? `e${Math.max(0, Math.min(100, Math.round(parsed.metadata.efficiency)))}`
        : "";
    const rows = (parsed.grid ?? []).map((r) =>
      [...stripEmojiVariationSelectors(r)].map((ch) => TO_ASCII[ch] ?? "").join(""),
    );
    if (rows.length !== 4 || rows.some((r) => r.length !== 4)) return "";
    return `fbg${found}${b}${e}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const found = Number.parseInt(m[1]!, 10);
    const playersUsed = m[2] !== undefined ? Number.parseInt(m[2], 10) : undefined;
    const efficiency = m[3] !== undefined ? Number.parseInt(m[3], 10) : undefined;
    const grid = m[4]!.split("/").map((r) => [...r].map((ch) => FROM_ASCII[ch] ?? "🟥").join(""));
    const label =
      playersUsed !== undefined ? `BINGO in ${playersUsed} (${found}/16)` : `${found}/16`;
    return {
      summaryLabel: label,
      grid,
      metadata: {
        found,
        ...(playersUsed !== undefined ? { playersUsed } : {}),
        ...(efficiency !== undefined ? { efficiency } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 5) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const found = Number.parseInt(hm[2]!, 10);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1 || found < 0 || found > 16) {
      return null;
    }

    const bingoMatch = text.match(BINGO_IN_RE);
    const effMatch = text.match(EFFICIENCY_RE);
    const playersUsed = bingoMatch ? parseFormattedInt(bingoMatch[1]!) : undefined;
    const efficiency = effMatch ? Number.parseInt(effMatch[1]!, 10) : undefined;

    const grid = lines
      .slice(1)
      .map(stripEmojiVariationSelectors)
      .filter((l) => ROW_RE.test(l));
    if (grid.length !== 4) return null;

    const won = found === 16;
    const label =
      playersUsed !== undefined ? `BINGO in ${playersUsed} (${found}/16)` : `${found}/16`;
    const base: NotationEncodeInput = {
      gameSlug: "footballbingo",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score: found,
      maxScore: 16,
      won,
      summaryLabel: label,
      grid,
      metadata: {
        found,
        ...(playersUsed !== undefined ? { playersUsed } : {}),
        ...(efficiency !== undefined ? { efficiency } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
