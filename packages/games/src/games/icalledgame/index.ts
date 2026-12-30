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

// Verified in https://icalledgame.hoopgrids.com/main.f660cd0c1561e969.js (generatePerms: id 1 = 2023-12-25)
const ICALLEDGAME_EPOCH = "2023-12-24";

const HEADER_RE =
  /^(?:🔥🏀\s*)?I\s+CALLED\s+GAME(?:\s*🏀)?\s+#((?:\d{1,3}(?:[,.'’ ]\d{3})+|\d+))\s*$/imu;
const SCORE_RE = /^Score:\s*(\d{1,4})\s*\/\s*1000\s*$/im;
const TEAMS_SKIP_RE = /^Teams:\s*Skipped\.?\s*$/im;
const TEAMS_RE = /^Teams:\s*🏠\s*([✅❌]+)\s+vs\s+✈️?\s*([✅❌]+)\s*$/imu;
const YEAR_RE = /^Year:\s*([✅❌]+)\s*$/imu;
const TYPE_RE = /^Game\s+Type:\s*([✅❌]+)\s*$/imu;
const COACHES_SKIP_RE = /^Coaches:\s*Skipped\.?\s*$/im;
const COACHES_RE = /^Coaches:\s*🏠\s*([✅❌]+)\s+vs\s+✈️?\s*([✅❌]+)\s*$/imu;
const PLAYERS_SKIP_RE = /^Players:\s*Skipped\.?\s*$/im;
const PLAYERS_RE = /^Players:\s*🏠\s*(\d+)\s*\/\s*(\d+)\s+✈️?\s*(\d+)\s*\/\s*(\d+)\s*$/imu;
const PCT_RE = /^Percentile\s+Rank:\s*(\d+(?:\.\d+)?)\s*$/im;
const LAST_LINE_RE = /^([^:\n]+?):\s*([✅❌]+)\s*$/u;

const NOTATION_RE =
  /^icg(\d{1,4})p(\d{1,5}):(S|[YN]{1,2}_[YN]{1,2})\/([YN]{1,2})\/([YN]{1,2})\/(S|[YN]{1,2}_[YN]{1,2})\/(S|\d+-\d+_\d+-\d+)\/([LU]~[A-Za-z0-9%._~-]*~[YN]{1,2})$/;

function marksToAscii(s: string): string {
  return [...s.replace(/\uFE0F/g, "")]
    .map((ch) => (ch === "✅" ? "Y" : ch === "❌" ? "N" : ""))
    .join("");
}

function asciiToMarks(code: string): string {
  return [...code].map((ch) => (ch === "Y" ? "✅" : "❌")).join("");
}

function buildGrid(
  teams: string,
  year: string,
  gameType: string,
  coaches: string,
  players: string,
  lastLabel: string,
  lastMarks: string,
  pctHundredths: number,
  hasPct: boolean,
): string[] {
  const lines: string[] = [];
  if (teams === "S") {
    lines.push("Teams: Skipped.");
  } else {
    const [h, a] = teams.split("_");
    lines.push(`Teams:🏠${asciiToMarks(h!)} vs ✈️${asciiToMarks(a!)}`);
  }
  lines.push(`Year: ${asciiToMarks(year)}`);
  lines.push(`Game Type: ${asciiToMarks(gameType)}`);
  if (coaches === "S") {
    lines.push("Coaches: Skipped.");
  } else {
    const [h, a] = coaches.split("_");
    lines.push(`Coaches:🏠${asciiToMarks(h!)} vs ✈️${asciiToMarks(a!)}`);
  }
  if (players === "S") {
    lines.push("Players: Skipped.");
  } else {
    const [hp, ap] = players.split("_");
    const [h1, h2] = hp!.split("-");
    const [a1, a2] = ap!.split("-");
    lines.push(`Players: 🏠${h1}/${h2} ✈️${a1}/${a2}`);
  }
  lines.push(`${lastLabel}: ${asciiToMarks(lastMarks)}`);
  if (hasPct) {
    lines.push(`Percentile Rank: ${(pctHundredths / 100).toFixed(2)}`);
  }
  return lines;
}

export const icalledgameGame: GameDefinition = {
  slug: "icalledgame",
  name: "I Called Game",
  url: "https://icalledgame.hoopgrids.com/",
  accentColor: "#b45309",
  icon: "🏀",
  description:
    "Identify the NBA game, year, coaches, players, and final shot from classic basketball clips to score up to 1,000 points.",
  direction: "higher_better",
  maxScore: 1000,
  epochDate: ICALLEDGAME_EPOCH,
  notationVersion: 1,
  encodeNotation(parsed: NotationEncodeInput): string {
    const m = parsed.metadata ?? {};
    const score = Math.max(0, Math.min(1000, Math.round(parsed.score)));
    const pct = Math.max(
      0,
      Math.min(10000, Math.round(Number(m.pctHundredths ?? 0))),
    );
    const t = String(m.teams ?? "");
    const y = String(m.year ?? "");
    const g = String(m.gameType ?? "");
    const c = String(m.coaches ?? "");
    const pl = String(m.players ?? "");
    const ls = String(m.last ?? "");
    return `icg${score}p${pct}:${t}/${y}/${g}/${c}/${pl}/${ls}`;
  },
  decodeNotation(notation: string, version = 1): DecodedScore | null {
    if (version !== 1) return null;
    const m = notation.match(NOTATION_RE);
    if (!m) return null;
    const score = Number.parseInt(m[1]!, 10);
    const pctHundredths = Number.parseInt(m[2]!, 10);
    const teams = m[3]!;
    const year = m[4]!;
    const gameType = m[5]!;
    const coaches = m[6]!;
    const players = m[7]!;
    const lastParts = m[8]!.split("~");
    const lastLabel =
      lastParts[0] === "L"
        ? "Last Shot"
        : decodeURIComponent(lastParts[1] ?? "Last Shot");
    const lastMarks = lastParts[2]!;
    return {
      summaryLabel: `${score}/1000`,
      grid: buildGrid(
        teams,
        year,
        gameType,
        coaches,
        players,
        lastLabel,
        lastMarks,
        pctHundredths,
        true,
      ),
      metadata: {
        won: true,
        pctHundredths,
        teams,
        year,
        gameType,
        coaches,
        players,
        last: m[8]!,
      },
    };
  },
  parse(rawText: string): ParsedScore | null {
    const text = normalizeShareText(rawText);
    const hm = text.match(HEADER_RE);
    const sm = text.match(SCORE_RE);
    if (!hm || !sm) return null;

    const puzzleNumber = parseFormattedInt(hm[1]!);
    const score = Number.parseInt(sm[1]!, 10);
    if (!Number.isFinite(puzzleNumber) || puzzleNumber < 1) return null;
    if (!Number.isFinite(score) || score < 0 || score > 1000) return null;

    let teams: string | null = null;
    if (TEAMS_SKIP_RE.test(text)) teams = "S";
    else {
      const tm = text.match(TEAMS_RE);
      if (tm) teams = `${marksToAscii(tm[1]!)}_${marksToAscii(tm[2]!)}`;
    }
    const ym = text.match(YEAR_RE);
    const gm = text.match(TYPE_RE);
    let coaches: string | null = null;
    if (COACHES_SKIP_RE.test(text)) coaches = "S";
    else {
      const cm = text.match(COACHES_RE);
      if (cm) coaches = `${marksToAscii(cm[1]!)}_${marksToAscii(cm[2]!)}`;
    }
    let players: string | null = null;
    if (PLAYERS_SKIP_RE.test(text)) players = "S";
    else {
      const pm = text.match(PLAYERS_RE);
      if (pm) players = `${pm[1]}-${pm[2]}_${pm[3]}-${pm[4]}`;
    }

    if (!teams || !ym || !gm || !coaches || !players) return null;

    const year = marksToAscii(ym[1]!);
    const gameType = marksToAscii(gm[1]!);

    // Find the last-shot / unique final question line (the mark line after Players:)
    const lines = text.split("\n").map((l) => l.trim());
    const playersIdx = lines.findIndex((l) => /^Players:/i.test(l));
    let lastLabel = "Last Shot";
    let lastMarks = "Y";
    let lastFound = false;
    for (let i = Math.max(0, playersIdx + 1); i < lines.length; i++) {
      const lm = lines[i]!.match(LAST_LINE_RE);
      if (lm) {
        lastLabel = lm[1]!.trim();
        lastMarks = marksToAscii(lm[2]!);
        lastFound = true;
        break;
      }
    }
    if (!lastFound || !lastMarks) return null;

    const pctMatch = text.match(PCT_RE);
    const pctHundredths = pctMatch
      ? Math.round(Number.parseFloat(pctMatch[1]!) * 100)
      : 0;
    const lastToken =
      lastLabel === "Last Shot"
        ? `L~~${lastMarks}`
        : `U~${encodeURIComponent(lastLabel)}~${lastMarks}`;

    const base: NotationEncodeInput = {
      gameSlug: "icalledgame",
      puzzleNumber,
      puzzleDate: getPuzzleDateFromEpoch(ICALLEDGAME_EPOCH, puzzleNumber),
      score,
      maxScore: 1000,
      won: true,
      summaryLabel: `${score}/1000`,
      grid: buildGrid(
        teams,
        year,
        gameType,
        coaches,
        players,
        lastLabel,
        lastMarks,
        pctHundredths,
        true,
      ),
      metadata: {
        won: true,
        pctHundredths,
        teams,
        year,
        gameType,
        coaches,
        players,
        last: lastToken,
      },
    };
    const notation = this.encodeNotation(base);
    if (!NOTATION_RE.test(notation)) return null;
    return { ...base, notation, notationVersion: 1 };
  },
};
