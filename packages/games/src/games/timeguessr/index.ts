import { decodeTokenRows, encodeTokenRows } from "../../notation.js";
import {
  getPuzzleDateFromEpoch,
  normalizeFormattedDecimalString,
  normalizeShareText,
  parseFormattedInt,
} from "../../normalize.js";
import type {
  DecodedScore,
  GameDefinition,
  NotationEncodeInput,
  ParsedScore,
} from "../../types.js";

const TIMEGUESSR_HEADER_RE =
  /^TimeGuessr\s+#?((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*(?:[·•⋅\-–—:|]\s*|\s+)((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*\/\s*50[,.'’ ]?000/i;
const TIMEGUESSR_ROUND_RE =
  /^(?:(?:[1-9]\uFE0F?\u20E3|🔟|\d+[.)]?)\s*)?🏆\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))(?:\s*pts?)?(?:\s*[·•⋅\-–—|,]\s*|\s+)[📅📆]\s*(\d+)\s*(?:y|yr|yrs|years?)\b(?:\s*[·•⋅\-–—|,]\s*|\s+)[🌍🌎🌏]\s*((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+)(?:[.,]\d+)?)\s*(mi|ft|yd|km|m)\b(?:\s+https?:\/\/\S+)?$/iu;
const TIMEGUESSR_TILE_ROW_RE =
  /^[🌎🌍🌏]\s*([🟩🟨🟧🟥⬛⬜]{1,3})\s*[📅📆]\s*([🟩🟨🟧🟥⬛⬜]{1,3})$/u;
const TIMEGUESSR_ROUND_NOTATION_RE =
  /^(\d{1,5}):(\d{1,5}-\d+y-\d+(?:\.\d+)?(?:mi|ft|yd|km|m)(?:\/\d{1,5}-\d+y-\d+(?:\.\d+)?(?:mi|ft|yd|km|m))*)$/;
const TIMEGUESSR_ROUND_PART_RE =
  /^(\d{1,5})-(\d+)y-(\d+(?:\.\d+)?)(mi|ft|yd|km|m)$/;
const TIMEGUESSR_TILE_NOTATION_RE =
  /^(\d{1,5}):([GYORBW]{1,3}-[GYORBW]{1,3}(?:\/[GYORBW]{1,3}-[GYORBW]{1,3})*)$/;
// TimeGuessr #1 launched on 2023-06-01, so puzzle #0 epoch is 2023-05-31
const TIMEGUESSR_EPOCH = "2023-05-31";

const ROUND_KEYCAPS = [
  "1️⃣",
  "2️⃣",
  "3️⃣",
  "4️⃣",
  "5️⃣",
  "6️⃣",
  "7️⃣",
  "8️⃣",
  "9️⃣",
  "🔟",
] as const;

const TIMEGUESSR_TO_ASCII: Record<string, string> = {
  "🟩": "G",
  "🟨": "Y",
  "🟧": "O",
  "🟥": "R",
  "⬛": "B",
  "⬜": "W",
};

const ASCII_TO_TIMEGUESSR: Record<string, string> = {
  G: "🟩",
  Y: "🟨",
  O: "🟧",
  R: "🟥",
  B: "⬛",
  W: "⬜",
};

interface ParsedRoundRow {
  points: number;
  years: number;
  distance: string;
  unit: string;
}

function summarizeTimeGuessr(points: number): string {
  return `${points.toLocaleString("en-US")}/50,000`;
}

function formatTimeGuessrRoundLine(
  index: number,
  points: number,
  years: number,
  distance: string,
  unit: string,
): string {
  const roundBadge = ROUND_KEYCAPS[index] ?? `${index + 1}.`;
  return `${roundBadge} 🏆${points.toLocaleString("en-US")} · 📅 ${years}y · 🌍 ${distance}${unit}`;
}

function parseTimeGuessrRoundRow(line: string): ParsedRoundRow | null {
  const m = line.match(TIMEGUESSR_ROUND_RE);
  if (!m) return null;
  const points = parseFormattedInt(m[1]!);
  const years = Number.parseInt(m[2]!, 10);
  const distance = normalizeFormattedDecimalString(m[3]!);
  const unit = m[4]!.toLowerCase();
  if (
    !Number.isFinite(points) ||
    points < 0 ||
    points > 10000 ||
    !Number.isFinite(years) ||
    years < 0 ||
    !/^\d+(?:\.\d+)?$/.test(distance)
  ) {
    return null;
  }
  return { points, years, distance, unit };
}

export const timeguessrGame: GameDefinition = {
  slug: "timeguessr",
  name: "TimeGuessr",
  url: "https://timeguessr.com/play?mode=daily",
  accentColor: "#d97706",
  icon: "📸",
  description: "Pinpoint the year and location of 5 historical photographs.",
  direction: "higher_better",
  maxScore: 50000,
  epochDate: TIMEGUESSR_EPOCH,
  resetUtcHour: 7,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    if (parsed.grid.length === 0) return "";
    const rawPoints =
      typeof parsed.metadata.points === "number"
        ? parsed.metadata.points
        : parsed.score;
    const totalPoints = Math.max(0, Math.min(50000, Math.round(rawPoints)));

    const roundParts: string[] = [];
    for (const line of parsed.grid) {
      const round = parseTimeGuessrRoundRow(line);
      if (!round) break;
      roundParts.push(`${round.points}-${round.years}y-${round.distance}${round.unit}`);
    }
    if (roundParts.length === parsed.grid.length) {
      return `${totalPoints}:${roundParts.join("/")}`;
    }

    const tileParts: string[] = [];
    for (const line of parsed.grid) {
      const m = line.match(TIMEGUESSR_TILE_ROW_RE);
      if (!m) return "";
      const geoAscii = encodeTokenRows([m[1]!], TIMEGUESSR_TO_ASCII);
      const dateAscii = encodeTokenRows([m[2]!], TIMEGUESSR_TO_ASCII);
      if (!geoAscii || !dateAscii) return "";
      tileParts.push(`${geoAscii}-${dateAscii}`);
    }
    if (tileParts.length === 0) return "";
    return `${totalPoints}:${tileParts.join("/")}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;

    const roundMatch = notation.match(TIMEGUESSR_ROUND_NOTATION_RE);
    if (roundMatch) {
      const points = Number.parseInt(roundMatch[1]!, 10);
      if (points < 0 || points > 50000) return null;

      const parts = roundMatch[2]!.split("/");
      const grid: string[] = [];
      for (let i = 0; i < parts.length; i++) {
        const rm = parts[i]!.match(TIMEGUESSR_ROUND_PART_RE);
        if (!rm) return null;
        const roundPts = Number.parseInt(rm[1]!, 10);
        const years = Number.parseInt(rm[2]!, 10);
        const distance = rm[3]!;
        const unit = rm[4]!;
        if (roundPts < 0 || roundPts > 10000) return null;
        grid.push(formatTimeGuessrRoundLine(i, roundPts, years, distance, unit));
      }
      if (grid.length === 0) return null;

      return {
        summaryLabel: summarizeTimeGuessr(points),
        grid,
        metadata: { points },
      };
    }

    const tileMatch = notation.match(TIMEGUESSR_TILE_NOTATION_RE);
    if (!tileMatch) return null;

    const points = Number.parseInt(tileMatch[1]!, 10);
    if (points < 0 || points > 50000) return null;

    const grid: string[] = [];
    for (const part of tileMatch[2]!.split("/")) {
      const [geoAscii, dateAscii] = part.split("-");
      if (!geoAscii || !dateAscii) return null;
      const geoRows = decodeTokenRows(geoAscii, ASCII_TO_TIMEGUESSR);
      const dateRows = decodeTokenRows(dateAscii, ASCII_TO_TIMEGUESSR);
      if (!geoRows?.[0] || !dateRows?.[0]) return null;
      grid.push(`🌎${geoRows[0]} 📅${dateRows[0]}`);
    }
    if (grid.length === 0) return null;

    return {
      summaryLabel: summarizeTimeGuessr(points),
      grid,
      metadata: { points },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let headerMatch: RegExpMatchArray | null = null;
    let headerIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i]?.match(TIMEGUESSR_HEADER_RE);
      if (m) {
        headerMatch = m;
        headerIdx = i;
        break;
      }
    }
    if (!headerMatch || headerIdx === -1) return null;

    const puzzleNumber = parseFormattedInt(headerMatch[1]!);
    const score = parseFormattedInt(headerMatch[2]!);
    if (score < 0 || score > 50000) return null;

    const roundRows: string[] = [];
    const tileRows: string[] = [];
    for (const line of lines.slice(headerIdx + 1)) {
      const round = parseTimeGuessrRoundRow(line);
      if (round) {
        roundRows.push(
          formatTimeGuessrRoundLine(
            roundRows.length,
            round.points,
            round.years,
            round.distance,
            round.unit,
          ),
        );
        continue;
      }
      const tileMatch = line.match(TIMEGUESSR_TILE_ROW_RE);
      if (tileMatch) {
        tileRows.push(`🌎${tileMatch[1]!} 📅${tileMatch[2]!}`);
      }
    }
    const grid = roundRows.length > 0 ? roundRows : tileRows;
    if (grid.length === 0) return null;

    const base: NotationEncodeInput = {
      gameSlug: "timeguessr",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(TIMEGUESSR_EPOCH, puzzleNumber),
      score,
      maxScore: 50000,
      won: true,
      summaryLabel: summarizeTimeGuessr(score),
      grid,
      metadata: { points: score },
    };
    const notation = this.encodeNotation(base);
    if (
      !TIMEGUESSR_ROUND_NOTATION_RE.test(notation) &&
      !TIMEGUESSR_TILE_NOTATION_RE.test(notation)
    ) {
      return null;
    }

    return {
      ...base,
      notation,
      notationVersion: 1,
    };
  },
};
