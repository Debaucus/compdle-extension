import {
  normalizeShareText,
  parseDateFromText,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParseShareOptions,
  ParsedScore,
} from "../../types.js";

const ECHOCHESS_STARS_RE = /^([⭐☆]{3})$/u;
const ECHOCHESS_MOVES_RE = /^(\d{1,3})\s+moves?$/im;
const ECHOCHESS_TRIES_RE = /^(\d{1,3})\s+(?:try|tries)$/im;
const ECHOCHESS_NOTATION_RE = /^ec(\d{1,3}):([0-3])s(\d{1,3})t$/;

export const echochessGame: GameDefinition = {
  slug: "echochess",
  name: "Echo Chess",
  url: "https://echochess.com/",
  accentColor: "#6366f1",
  icon: "♚",
  description:
    "Capture every piece on the board by transforming into each piece you take: fewest moves earns 3 Echo stars.",
  direction: "lower_better",
  maxScore: 30,
  epochDate: "2024-03-01",
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const moves = Math.round(parsed.score);
    const stars =
      typeof parsed.metadata?.stars === "number"
        ? Math.max(0, Math.min(3, Math.round(parsed.metadata.stars)))
        : 0;
    const tries =
      typeof parsed.metadata?.tries === "number"
        ? Math.max(1, Math.min(999, Math.round(parsed.metadata.tries)))
        : 1;
    if (!Number.isFinite(moves) || moves < 1 || moves > 999) return "";
    return `ec${moves}:${stars}s${tries}t`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const match = notation.match(ECHOCHESS_NOTATION_RE);
    if (!match) return null;
    const moves = Number.parseInt(match[1]!, 10);
    const stars = Number.parseInt(match[2]!, 10);
    const tries = Number.parseInt(match[3]!, 10);
    if (moves < 1 || moves > 999 || stars < 0 || stars > 3 || tries < 1 || tries > 999) {
      return null;
    }
    const starRow = `${"⭐".repeat(stars)}${"☆".repeat(3 - stars)}`;
    return {
      summaryLabel: `${moves} ${moves === 1 ? "move" : "moves"}`,
      grid: [starRow, `${tries} ${tries === 1 ? "try" : "tries"} · ${moves} ${moves === 1 ? "move" : "moves"}`],
      metadata: { moves, stars, tries },
    };
  },
  parse(rawText: string, options?: ParseShareOptions): ParsedScore | null {
    const text = normalizeShareText(rawText);
    if (!/^ECHO\s+CHESS\b/im.test(text) || /^ECHO\s+CHESS\s*\n\s*Blitz\s+Mode\b/im.test(text)) {
      return null;
    }

    const movesMatch = text.match(ECHOCHESS_MOVES_RE);
    if (!movesMatch) return null;
    const moves = Number.parseInt(movesMatch[1]!, 10);
    if (!Number.isFinite(moves) || moves < 1 || moves > 999) return null;

    const triesMatch = text.match(ECHOCHESS_TRIES_RE);
    const tries = triesMatch ? Number.parseInt(triesMatch[1]!, 10) : 1;
    let stars = 0;
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const starLine = lines.find((l) => ECHOCHESS_STARS_RE.test(l));
    if (starLine) {
      stars = Array.from(starLine).filter((ch) => ch === "⭐").length;
    }

    const puzzleTitle =
      lines[1] && !/^[⬜✅🟨⭐☆]/.test(lines[1]) ? lines[1] : undefined;
    const puzzleDate =
      parseDateFromText(text) ??
      options?.fallbackDate ??
      new Date().toISOString().slice(0, 10);
    const dateNum = Number.parseInt(puzzleDate.replace(/-/g, ""), 10);
    const starRow = `${"⭐".repeat(stars)}${"☆".repeat(3 - stars)}`;

    const base: NotationEncodeInput = {
      gameSlug: "echochess",
      puzzleNumber: dateNum,
      puzzleDate,
      score: moves,
      maxScore: 30,
      won: stars > 0,
      summaryLabel: `${moves} ${moves === 1 ? "move" : "moves"}`,
      grid: [starRow, `${tries} ${tries === 1 ? "try" : "tries"} · ${moves} ${moves === 1 ? "move" : "moves"}`],
      metadata: { moves, stars, tries },
    };
    const notation = this.encodeNotation(base);
    if (!ECHOCHESS_NOTATION_RE.test(notation)) return null;

    return {
      ...base,
      ...(puzzleTitle ? { puzzleTitle } : {}),
      notation,
      notationVersion: 1,
    };
  },
};
