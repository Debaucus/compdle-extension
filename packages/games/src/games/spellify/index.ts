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

// Originally launched March 2024 on Commander's Herald; transitioned to EDHREC July 2025
const SPELLIFY_EPOCH = "2024-03-01";

const SPELLIFY_HEADER_RE = /^Spellify(?:\s+(Hard\s+Mode))?\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\b(?!\s*\(\d+\s+of\s+\d+\))/im;
const SPELLIFY_SALT_RE = /^Spellify\s+Salt\b/im;
const SPELLIFY_RESULT_LINE_RE = /^((?:🟩|🟥)*(?:✅|❌))$/u;
const SPELLIFY_NOTATION_RE = /^sp([nh])([wx]):([GR]*)$/;

export const spellifyGame: GameDefinition = {
  slug: "spellify",
  name: "Spellify",
  url: "https://edhrec.com/games/spellify",
  accentColor: "#7e22ce",
  icon: "✨",
  description:
    "Solve today's Magic: The Gathering card name in a hangman-style daily word puzzle by EDHREC.",
  direction: "lower_better",
  maxScore: 8,
  epochDate: SPELLIFY_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const mode = parsed.metadata?.hardMode === true ? "h" : "n";
    const flag = parsed.won ? "w" : "x";
    const marks =
      typeof parsed.metadata?.marks === "string"
        ? parsed.metadata.marks.replace(/[^GR]/g, "")
        : "";
    return `sp${mode}${flag}:${marks}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(SPELLIFY_NOTATION_RE);
    if (!match) return null;
    const hardMode = match[1] === "h";
    const won = match[2] === "w";
    const marks = match[3] ?? "";
    const misses = [...marks].filter((c) => c === "R").length;
    const row = `${[...marks].map((c) => (c === "G" ? "🟩" : "🟥")).join("")}${won ? "✅" : "❌"}`;
    return {
      summaryLabel: won
        ? `${misses} ${misses === 1 ? "miss" : "misses"}`
        : "X",
      grid: [row],
      metadata: { hardMode, won, marks, misses },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!text || SPELLIFY_SALT_RE.test(text)) return null;

    const headerMatch = text.match(SPELLIFY_HEADER_RE);
    if (!headerMatch) return null;

    const hardMode = Boolean(headerMatch[1]);
    const puzzleNumber = parseFormattedInt(headerMatch[2]!);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber <= 0) return null;

    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const resultLine = lines.find((l) => SPELLIFY_RESULT_LINE_RE.test(l));
    if (!resultLine) return null;

    const won = resultLine.endsWith("✅");
    const marks = Array.from(resultLine)
      .filter((ch) => ch === "🟩" || ch === "🟥")
      .map((ch) => (ch === "🟩" ? "G" : "R"))
      .join("");
    const misses = [...marks].filter((c) => c === "R").length;
    const score = won ? misses : 9;

    const puzzleDate = getPuzzleDateFromEpoch(SPELLIFY_EPOCH, puzzleNumber);
    const base: NotationEncodeInput = {
      gameSlug: "spellify",
      puzzleNumber,
      puzzleDate,
      score,
      maxScore: 8,
      won,
      summaryLabel: won
        ? `${misses} ${misses === 1 ? "miss" : "misses"}`
        : "X",
      grid: [resultLine],
      metadata: { hardMode, won, marks, misses },
    };
    const notation = this.encodeNotation(base);
    if (!SPELLIFY_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
