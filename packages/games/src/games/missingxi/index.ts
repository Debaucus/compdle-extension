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

// startDate = 2025-07-26 (#1) -> epoch (#0) is 2025-07-25
const EPOCH = "2025-07-25";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(
  `^#?MissingXI\\s+#?(${NUM})\\s+(\\d{1,2})\\/11\\s+(${NUM})\\b`,
  "iu",
);
const GRID_LINE_RE = /^(?:🟩|[0-9]\u20E3|🔟|\*\u20E3|❓)+$/u;
const NOTATION_RE = /^m11(\d{1,2})g(\d+)(?::([G0-9T*?]+(?:\/[G0-9T*?]+)*))?$/;

const TOKEN_RE = /(🟩)|([0-9])\u20E3|(🔟)|(\*)\u20E3|(❓)/gu;

function rowToAscii(line: string): string {
  const out: string[] = [];
  for (const m of stripEmojiVariationSelectors(line).matchAll(TOKEN_RE)) {
    if (m[1]) out.push("G");
    else if (m[2]) out.push(m[2]);
    else if (m[3]) out.push("T");
    else if (m[4]) out.push("*");
    else if (m[5]) out.push("?");
  }
  return out.join("");
}

function asciiToRow(code: string): string {
  return [...code]
    .map((ch) =>
      ch === "G"
        ? "🟩"
        : ch === "T"
          ? "🔟"
          : ch === "*"
            ? "*️⃣"
            : ch === "?"
              ? "❓"
              : `${ch}\uFE0F\u20E3`,
    )
    .join("");
}

export const missingxiGame: GameDefinition = {
  slug: "missingxi",
  name: "Missing XI",
  url: "https://playfootball.games/missing-11/global/",
  accentColor: "#0284c7",
  icon: "1️⃣",
  description:
    "Guess the complete starting XI from a classic memorable football match.",
  direction: "higher_better",
  maxScore: 11,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const found = Math.max(0, Math.min(11, Math.round(parsed.score)));
    const guesses = Math.max(0, Math.round(Number(parsed.metadata?.guesses ?? found)));
    const rows = (parsed.grid ?? []).map(rowToAscii).filter(Boolean);
    return rows.length > 0 ? `m11${found}g${guesses}:${rows.join("/")}` : `m11${found}g${guesses}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const found = Number.parseInt(m[1]!, 10);
    const guesses = Number.parseInt(m[2]!, 10);
    const grid = m[3] ? m[3].split("/").map(asciiToRow) : [];
    return {
      summaryLabel: `${found}/11 (${guesses} guesses)`,
      grid,
      metadata: { found, guesses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const found = Number.parseInt(hm[2]!, 10);
    const guesses = parseFormattedInt(hm[3]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1 || found < 0 || found > 11) {
      return null;
    }

    const grid = lines
      .slice(1)
      .filter((l) => GRID_LINE_RE.test(stripEmojiVariationSelectors(l)));
    if (grid.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "missingxi",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score: found,
      maxScore: 11,
      won: found === 11,
      summaryLabel: `${found}/11 (${guesses} guesses)`,
      grid,
      metadata: { found, guesses },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
