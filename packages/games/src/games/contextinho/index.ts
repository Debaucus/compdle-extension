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

// startDate = 2024-08-29 (#1) -> epoch (#0) is 2024-08-28
const EPOCH = "2024-08-28";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(
  `^#?Contextinho\\s+#?(${NUM})\\s+(solved\\s+in|failed\\s+with)\\s+(${NUM})\\s+guess(?:es)?(?:\\s+and\\s+(\\d+)\\s+hints?)?\\b`,
  "iu",
);
const BAR_RE = /^(🟩|🟧|🟥)\s+(\d+)$/u;
const NOTATION_RE = /^ctx([wx])(\d+)h(\d+):g(\d+)o(\d+)r(\d+)$/;

export const contextinhoGame: GameDefinition = {
  slug: "contextinho",
  name: "Contextinho",
  url: "https://playfootball.games/contextinho/",
  accentColor: "#f59e0b",
  icon: "🧠",
  description:
    "Find the secret footballer by making guesses ranked by similarity.",
  direction: "lower_better",
  maxScore: 100,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const flag = parsed.won ? "w" : "x";
    const guesses = Math.max(0, Math.round(parsed.score));
    const hints = Math.max(0, Math.round(Number(parsed.metadata?.hints ?? 0)));
    const g = Math.max(0, Math.round(Number(parsed.metadata?.green ?? 0)));
    const o = Math.max(0, Math.round(Number(parsed.metadata?.orange ?? 0)));
    const r = Math.max(0, Math.round(Number(parsed.metadata?.red ?? 0)));
    return `ctx${flag}${guesses}h${hints}:g${g}o${o}r${r}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const won = m[1] === "w";
    const guesses = Number.parseInt(m[2]!, 10);
    const hints = Number.parseInt(m[3]!, 10);
    const green = Number.parseInt(m[4]!, 10);
    const orange = Number.parseInt(m[5]!, 10);
    const red = Number.parseInt(m[6]!, 10);
    const grid = [
      ...(green > 0 ? [`🟩 ${green}`] : []),
      ...(orange > 0 ? [`🟧 ${orange}`] : []),
      ...(red > 0 ? [`🟥 ${red}`] : []),
    ];
    const gWord = guesses === 1 ? "guess" : "guesses";
    const hSuffix = hints > 0 ? ` (${hints} ${hints === 1 ? "hint" : "hints"})` : "";
    return {
      summaryLabel: won ? `${guesses} ${gWord}${hSuffix}` : `Failed (${guesses} ${gWord}${hSuffix})`,
      grid,
      metadata: { won, guesses, hints, green, orange, red },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const won = hm[2]!.toLowerCase().startsWith("solved");
    const guesses = parseFormattedInt(hm[3]!);
    const hints = hm[4] ? Number.parseInt(hm[4], 10) : 0;
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1 || !Number.isFinite(guesses)) {
      return null;
    }

    let green = 0;
    let orange = 0;
    let red = 0;
    for (const line of lines.slice(1)) {
      const bm = stripEmojiVariationSelectors(line).match(BAR_RE);
      if (!bm) continue;
      const n = Number.parseInt(bm[2]!, 10);
      if (bm[1] === "🟩") green = n;
      else if (bm[1] === "🟧") orange = n;
      else if (bm[1] === "🟥") red = n;
    }

    const gWord = guesses === 1 ? "guess" : "guesses";
    const hSuffix = hints > 0 ? ` (${hints} ${hints === 1 ? "hint" : "hints"})` : "";
    const grid = [
      ...(green > 0 ? [`🟩 ${green}`] : []),
      ...(orange > 0 ? [`🟧 ${orange}`] : []),
      ...(red > 0 ? [`🟥 ${red}`] : []),
    ];

    const base: NotationEncodeInput = {
      gameSlug: "contextinho",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score: guesses,
      maxScore: Math.max(100, guesses),
      won,
      summaryLabel: won ? `${guesses} ${gWord}${hSuffix}` : `Failed (${guesses} ${gWord}${hSuffix})`,
      grid,
      metadata: { won, guesses, hints, green, orange, red },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
