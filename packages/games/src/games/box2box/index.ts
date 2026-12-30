import {
  formatDurationSeconds,
  getPuzzleDateFromEpoch,
  normalizeShareText,
  parseDurationSeconds,
  parseFormattedInt,
  stripEmojiVariationSelectors,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

// European League startDate = 2023-05-16 (#1) -> epoch (#0) is 2023-05-15
const EPOCH = "2023-05-15";
const NUM = "(?:\\d{1,3}(?:[,.'’ ]\\d{3})+|\\d+)";
const HEADER_RE = new RegExp(`^(?:[^\\n#]+\\s+)?#?Box2Box\\s+#?(${NUM})\\b`, "iu");
const SCORE_RE = new RegExp(`^SCORE:\\s*(${NUM})\\s*$`, "im");
const CLEARED_RE = /^CLEARED\s+IN:\s*([0-9:]+)\s*$/im;
const LEVEL_RE = /^LEVEL:\s*(Easy|Normal|Hard)\s*$/im;
const ROW_RE = /^(?:[0-9]\u20E3|\*\u20E3|🟥){3}$/u;
const NOTATION_RE = /^b2b(\d+)(?:t(\d+))?(?:l([ENH]))?:([0-9*R]{3}\/[0-9*R]{3}\/[0-9*R]{3})$/;

const TOKEN_RE = /([0-9])\u20E3|(\*)\u20E3|(🟥)/gu;

function rowToAscii(line: string): string {
  const out: string[] = [];
  for (const m of stripEmojiVariationSelectors(line).matchAll(TOKEN_RE)) {
    if (m[1]) out.push(m[1]);
    else if (m[2]) out.push("*");
    else if (m[3]) out.push("R");
  }
  return out.join("");
}

function asciiToRow(code: string): string {
  return [...code]
    .map((ch) => (ch === "R" ? "🟥" : ch === "*" ? "*️⃣" : `${ch}\uFE0F\u20E3`))
    .join("");
}

export const box2boxGame: GameDefinition = {
  slug: "box2box",
  name: "Box2Box",
  url: "https://playfootball.games/box2box/european-league/",
  accentColor: "#0d9488",
  icon: "⚽",
  description:
    "Complete the 3×3 single-player football tic-tac-toe grid by matching each row and column.",
  direction: "higher_better",
  maxScore: 9,
  epochDate: EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const score = Math.max(0, Math.round(parsed.score));
    const t =
      typeof parsed.metadata?.seconds === "number"
        ? `t${Math.max(0, Math.round(parsed.metadata.seconds))}`
        : "";
    const level =
      parsed.metadata?.level === "Easy"
        ? "lE"
        : parsed.metadata?.level === "Normal"
          ? "lN"
          : parsed.metadata?.level === "Hard"
            ? "lH"
            : "";
    const rows = (parsed.grid ?? []).slice(0, 3).map(rowToAscii);
    if (rows.length !== 3 || rows.some((r) => r.length !== 3)) return "";
    return `b2b${score}${t}${level}:${rows.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const seconds = m[2] !== undefined ? Number.parseInt(m[2], 10) : undefined;
    const level =
      m[3] === "E" ? "Easy" : m[3] === "N" ? "Normal" : m[3] === "H" ? "Hard" : undefined;
    const grid = m[4]!.split("/").map(asciiToRow);
    return {
      summaryLabel:
        seconds !== undefined ? `${score} (${formatDurationSeconds(seconds)})` : `${score} found`,
      grid,
      metadata: {
        score,
        ...(seconds !== undefined ? { seconds } : {}),
        ...(level ? { level } : {}),
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 4) return null;

    const hm = lines[0]!.match(HEADER_RE);
    if (!hm) return null;
    const puzzleNumber = parseFormattedInt(hm[1]!);
    const sm = text.match(SCORE_RE);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1 || !sm) return null;

    const score = parseFormattedInt(sm[1]!);
    const cm = text.match(CLEARED_RE);
    const seconds = cm ? (parseDurationSeconds(cm[1]!) ?? undefined) : undefined;
    const lm = text.match(LEVEL_RE);
    const level = lm ? lm[1]! : undefined;

    const grid = lines
      .slice(1)
      .map(stripEmojiVariationSelectors)
      .filter((l) => ROW_RE.test(l))
      .map((l) => asciiToRow(rowToAscii(l)));
    if (grid.length !== 3) return null;

    const won = !grid.join("").includes("🟥");
    const base: NotationEncodeInput = {
      gameSlug: "box2box",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(EPOCH, puzzleNumber),
      score,
      maxScore: Math.max(9, score),
      won,
      summaryLabel:
        seconds !== undefined ? `${score} (${formatDurationSeconds(seconds)})` : `${score} found`,
      grid,
      metadata: {
        score,
        ...(seconds !== undefined ? { seconds } : {}),
        ...(level ? { level } : {}),
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
