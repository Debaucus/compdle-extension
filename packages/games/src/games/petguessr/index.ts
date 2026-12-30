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

// Verified live against https://petguessr.com/api/puzzle on 2026-12-24 (#164 -> #1 = 2026-07-14)
const PETGUESSR_EPOCH = "2026-07-13";

const HEADER_RE = /^PetGuessr\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*[—–-]\s*(\d+)\s*\/\s*10\s*$/im;
const ROW_RE = /^(?:🐶|🐱|✅|❌){5}$/u;
const NOTATION_RE = /^ptg(10|[0-9]):([DCYX]{5})\/([DCYX]{5})$/;

function rowToAscii(line: string): string {
  return [...line.replace(/\uFE0F/g, "")]
    .map((ch) =>
      ch === "🐶"
        ? "D"
        : ch === "🐱"
          ? "C"
          : ch === "✅"
            ? "Y"
            : ch === "❌"
              ? "X"
              : "",
    )
    .join("");
}

function asciiToRow(code: string): string {
  return [...code]
    .map((ch) =>
      ch === "D" ? "🐶" : ch === "C" ? "🐱" : ch === "Y" ? "✅" : "❌",
    )
    .join("");
}

export const petguessrGame: GameDefinition = {
  slug: "petguessr",
  name: "PetGuessr",
  url: "https://petguessr.com/",
  accentColor: "#d97706",
  icon: "🐶",
  description:
    "Pair ten daily dogs and cats with their real names to score as many correct matches out of ten as possible.",
  direction: "higher_better",
  maxScore: 10,
  epochDate: PETGUESSR_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.max(0, Math.min(10, Math.round(parsed.score)));
    const rows = (parsed.grid ?? []).map(rowToAscii);
    if (rows.length !== 2 || rows.some((r) => r.length !== 5)) return "";
    return `ptg${score}:${rows[0]}/${rows[1]}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    return {
      summaryLabel: `${score}/10`,
      grid: [asciiToRow(m[2]!), asciiToRow(m[3]!)],
      metadata: { won: score > 0 },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    if (!hm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    const score = Number.parseInt(hm[2]!, 10);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    if (!Number.isFinite(score) || score < 0 || score > 10) return null;

    const rawRows = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => ROW_RE.test(l));
    if (rawRows.length !== 2) return null;

    const asciiRows = rawRows.map(rowToAscii);
    const grid = asciiRows.map(asciiToRow);

    const base: NotationEncodeInput = {
      gameSlug: "petguessr",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(PETGUESSR_EPOCH, puzzleNumber),
      score,
      maxScore: 10,
      won: score > 0,
      summaryLabel: `${score}/10`,
      grid,
      metadata: { won: score > 0 },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
