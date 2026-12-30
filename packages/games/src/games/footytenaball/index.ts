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

// startDate = 2024-03-08 (#1) -> epoch (#0) is 2024-03-07
const EPOCH = "2024-03-07";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(
  `^#?FootyTenaBall\\s+#?(${NUM})(?:\\s+(${NUM})\\s*pts)?\\s+(\\d{1,2})\\/10\\b`,
  "iu",
);
const ROW_RE = /^(🟩|🟥)\1(?:[1-9]\u20E3|🔟)(🟩|🟥)\2$/u;
const NOTATION_RE = /^ftb(\d{1,2})(?:p(\d+))?:([GR]{10})$/;

const KEYCAPS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];

function formatGrid(ascii: string): string[] {
  return [...ascii].map((ch, i) => {
    const sq = ch === "G" ? "🟩" : "🟥";
    return `${sq}${sq}${KEYCAPS[i]}${sq}${sq}`;
  });
}

export const footytenaballGame: GameDefinition = {
  slug: "footytenaball",
  name: "Footy TenaBall",
  url: "https://playfootball.games/football-tenable/",
  accentColor: "#16a34a",
  icon: "🔟",
  description:
    "Find all 10 top answers in PlayFootball's daily Tenable-style football quiz.",
  direction: "higher_better",
  maxScore: 10,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const found = Math.max(0, Math.min(10, Math.round(parsed.score)));
    const pts =
      typeof parsed.metadata?.points === "number"
        ? `p${Math.max(0, Math.round(parsed.metadata.points))}`
        : "";
    const mask = (parsed.grid ?? [])
      .map((line) => (line.includes("🟩") ? "G" : "R"))
      .join("");
    if (mask.length !== 10) return "";
    return `ftb${found}${pts}:${mask}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const found = Number.parseInt(m[1]!, 10);
    const points = m[2] !== undefined ? Number.parseInt(m[2], 10) : undefined;
    return {
      summaryLabel: points !== undefined ? `${points} pts (${found}/10)` : `${found}/10`,
      grid: formatGrid(m[3]!),
      metadata: points !== undefined ? { found, points } : { found },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const points = hm[2] !== undefined ? parseFormattedInt(hm[2]) : undefined;
    const found = Number.parseInt(hm[3]!, 10);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1 || found < 0 || found > 10) {
      return null;
    }

    const maskChars: string[] = [];
    for (const line of lines.slice(1)) {
      const cleaned = stripEmojiVariationSelectors(line);
      const rm = cleaned.match(ROW_RE);
      if (rm) maskChars.push(rm[1] === "🟩" ? "G" : "R");
    }
    if (maskChars.length !== 10) return null;

    const base: NotationEncodeInput = {
      gameSlug: "footytenaball",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score: found,
      maxScore: 10,
      won: found === 10,
      summaryLabel: points !== undefined ? `${points} pts (${found}/10)` : `${found}/10`,
      grid: formatGrid(maskChars.join("")),
      metadata: points !== undefined ? { found, points } : { found },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
