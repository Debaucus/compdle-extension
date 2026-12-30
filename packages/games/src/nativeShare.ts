import { formatDaybrixShareDate } from "./games/daybrix/index.js";
import { formatDialedShortDate } from "./games/dialedcolor/index.js";
import { formatFactualMonthDay } from "./games/factual/index.js";
import { formatMapTapMonthDay } from "./games/maptap/index.js";
import { formatNeighborleDayMon } from "./games/neighborle/index.js";
import { formatViewdleUsDate } from "./games/viewdle/index.js";
import { formatDailyHeadlinesMonthDay } from "./games/dailyheadlines/index.js";
import { formatTimeLineUsDate } from "./games/timelinegame/index.js";
import { formatDotHopperDate } from "./games/dothopper/index.js";
import { formatFarOutShortDate } from "./games/farout/index.js";
import { formatUmpscountDate } from "./games/umpscount/index.js";
import { formatDurationSeconds, parseFormattedInt } from "./normalize.js";
import { decodeScoreNotation, getGame } from "./registry.js";

export interface NativeShareInput {
  gameSlug: string;
  puzzleNumber: number;
  puzzleDate: string;
  score: number;
  maxScore: number;
  won: boolean;
  notation: string;
  notationVersion?: number;
  puzzleTitle?: string;
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function formatUsSlashDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${Number(m)}/${Number(d)}/${y}`;
}

function formatDotDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}.${m}.${y}`;
}

const FULL_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function formatFullMonthDayYear(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const mon = FULL_MONTHS[m - 1] ?? String(m);
  return `${mon} ${d} ${y}`;
}

function formatMonthDayYear(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const mon = SHORT_MONTHS[m - 1] ?? String(m);
  return `${mon} ${d}, ${y}`;
}

function formatShortMonthOrdinalYear(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const mon = SHORT_MONTHS[m - 1] ?? String(m);
  const mod100 = d % 100;
  const suffix =
    mod100 >= 11 && mod100 <= 13
      ? "th"
      : d % 10 === 1
        ? "st"
        : d % 10 === 2
          ? "nd"
          : d % 10 === 3
            ? "rd"
            : "th";
  return `${mon} ${d}${suffix} ${y}`;
}

/**
 * Reconstruct an authentic game-native share text block from stored score fields + notation.
 * Falls back to a clean one-line summary if notation is unavailable.
 */
export function formatNativeShareText(input: NativeShareInput): string {
  const decoded = decodeScoreNotation(
    input.gameSlug,
    input.notation,
    input.notationVersion ?? 1,
  );
  const game = getGame(input.gameSlug);

  if (!decoded) {
    return `${game?.icon ?? "🎯"} ${game?.name ?? input.gameSlug} #${input.puzzleNumber}: ${input.score}`;
  }

  switch (input.gameSlug) {
    case "wordle": {
      const num = input.puzzleNumber.toLocaleString("en-US");
      return [`Wordle ${num} ${decoded.summaryLabel}`, "", ...decoded.grid].join("\n");
    }

    case "connections": {
      return ["Connections", `Puzzle #${input.puzzleNumber}`, ...decoded.grid].join(
        "\n",
      );
    }

    case "strands": {
      const lines = [`Strands #${input.puzzleNumber}`];
      if (input.puzzleTitle) {
        lines.push(`“${input.puzzleTitle}”`);
      }
      lines.push(...decoded.grid);
      return lines.join("\n");
    }

    case "mini": {
      const dateStr = formatUsSlashDate(input.puzzleDate);
      return `I solved the ${dateStr} New York Times Mini Crossword in ${formatDurationSeconds(input.score)}!`;
    }

    case "crossword": {
      const dateStr = formatUsSlashDate(input.puzzleDate);
      return `I solved the ${dateStr} New York Times Crossword in ${formatDurationSeconds(input.score)}!`;
    }

    case "pips": {
      const tiers = Array.isArray(decoded.metadata.tiers)
        ? (decoded.metadata.tiers as Array<{
            difficulty: string;
            seconds: number;
            cookie: boolean;
          }>)
        : [];
      const emojiMap: Record<string, string> = {
        Easy: "🟢",
        Medium: "🟡",
        Hard: "🔴",
      };
      const tierLines = tiers.map(
        (t) =>
          `${t.difficulty} ${emojiMap[t.difficulty] ?? ""} ${formatDurationSeconds(t.seconds)}${t.cookie ? " 🍪" : ""}`.replace(
            /\s{2,}/g,
            " ",
          ),
      );
      return [`Pips #${input.puzzleNumber}`, ...tierLines].join("\n");
    }

    case "krillion": {
      const isPoints = typeof decoded.metadata.points === "number";
      if (isPoints) {
        return [
          `Krillion #${input.puzzleNumber} 🦐`,
          `${input.score}`,
          "",
          ...decoded.grid,
        ].join("\n");
      }
      return [
        `Krillion Daily Dive #${input.puzzleNumber}`,
        `Depth: ${input.score.toLocaleString("en-US")}m`,
        ...decoded.grid,
      ].join("\n");
    }

    case "fermi": {
      const pct =
        typeof decoded.metadata.percentile === "string"
          ? ` · ${decoded.metadata.percentile}`
          : "";
      const questionLines = decoded.grid.filter((line) => /^\d{1,2}\s/.test(line));
      return [
        `Fermi · No. ${input.puzzleNumber}`,
        ...questionLines,
        "─────────",
        `${decoded.summaryLabel} score${pct}`,
      ].join("\n");
    }

    case "globle": {
      const dateLabel = formatMonthDayYear(input.puzzleDate);
      const rows = [...decoded.grid];
      if (rows.length > 0) {
        const lastIdx = rows.length - 1;
        rows[lastIdx] = `${rows[lastIdx]} = ${input.won ? input.score : "X"}`;
      }
      return [`🌎 ${dateLabel} 🌍`, ...rows, "#globle"].join("\n");
    }

    case "dailyorbs": {
      const dateLabel = formatFullMonthDayYear(input.puzzleDate);
      return [
        `DailyOrbs ${dateLabel}`,
        `https://dailyorbs.com/${input.puzzleDate}?utm_source=share`,
        decoded.grid.join(""),
      ].join("\n");
    }

    case "waffle": {
      const outcome = input.won ? `${input.score}/5` : "X/5";
      return [`#waffle${input.puzzleNumber} ${outcome}`, "", ...decoded.grid].join("\n");
    }

    case "quordle":
      return [`Daily Quordle ${input.puzzleNumber}`, ...decoded.grid].join("\n");

    case "contexto": {
      const guesses =
        typeof decoded.metadata.guesses === "number"
          ? decoded.metadata.guesses
          : input.score;
      const hints =
        typeof decoded.metadata.hints === "number" ? decoded.metadata.hints : 0;
      const verb = input.won ? "got it" : "gave up";
      const guessWord = guesses === 1 ? "guess" : "guesses";
      const hintClause =
        hints > 0 ? ` and ${hints} ${hints === 1 ? "hint" : "hints"}` : "";
      return [
        `I played contexto.me #${input.puzzleNumber} and ${verb} in ${guesses} ${guessWord}${hintClause}.`,
        "",
        ...decoded.grid,
      ].join("\n");
    }

    case "octordle":
      return [
        `Daily Octordle #${input.puzzleNumber}`,
        ...decoded.grid,
        `Score: ${input.score}`,
      ].join("\n");

    case "worldle": {
      const dateLabel = formatDotDate(input.puzzleDate);
      const pctSuffix =
        typeof decoded.metadata.percentage === "number"
          ? ` (${decoded.metadata.percentage}%)`
          : "";
      return [
        `#Worldle #${input.puzzleNumber} (${dateLabel}) ${decoded.summaryLabel}${pctSuffix}`,
        ...decoded.grid,
      ].join("\n");
    }

    case "travle":
      return [
        `#travle #${input.puzzleNumber} ${decoded.summaryLabel.replace(/^X\s+/, "")}`,
        ...decoded.grid,
      ].join("\n");

    case "timeguessr":
      return [
        `TimeGuessr #${input.puzzleNumber} — ${input.score.toLocaleString("en-US")}/50,000`,
        ...decoded.grid,
        "https://timeguessr.com",
      ].join("\n");

    case "framed":
      return [`Framed #${input.puzzleNumber}`, ...decoded.grid].join("\n");

    case "bandle":
      return [`Bandle #${input.puzzleNumber} ${decoded.summaryLabel}`, ...decoded.grid].join("\n");

    case "costcodle":
      return [`Costcodle Classic #${input.puzzleNumber} ${decoded.summaryLabel}`, ...decoded.grid].join("\n");

    case "nerdle":
      return [`nerdlegame ${input.puzzleNumber} ${decoded.summaryLabel}`, "", ...decoded.grid].join("\n");

    case "queens":
      return `Queens #${input.puzzleNumber} | ${formatDurationSeconds(input.score)} 👑\nhttps://lnkd.in/queens`;

    case "pinpoint":
      return [
        `Pinpoint #${input.puzzleNumber} | ${decoded.summaryLabel} 📌`,
        ...decoded.grid,
        "https://lnkd.in/pinpoint",
      ].join("\n");

    case "tango":
      return `Tango #${input.puzzleNumber} | ${formatDurationSeconds(input.score)} ☀️🌙\nhttps://lnkd.in/tango`;

    case "crossclimb":
      return `Crossclimb #${input.puzzleNumber} | ${formatDurationSeconds(input.score)} 🪜\nhttps://lnkd.in/crossclimb`;

    case "catfishing":
      return [
        "catfishing.net",
        `#${input.puzzleNumber} - ${decoded.summaryLabel}`,
        ...decoded.grid,
      ].join("\n");

    case "tradle":
      return [`#Tradle #${input.puzzleNumber} ${decoded.summaryLabel}`, ...decoded.grid].join("\n");

    case "squaredle": {
      const found = decoded.metadata.foundWords;
      const total = decoded.metadata.totalWords;
      const bonus = decoded.metadata.bonusWords;
      const accuracy = decoded.metadata.accuracy;
      const wordPart =
        typeof found === "number" && typeof total === "number"
          ? ` ${found}/${total}${typeof bonus === "number" && bonus > 0 ? ` (+${bonus} bonus)` : ""}`
          : "";
      const accPart =
        typeof accuracy === "number" ? ` (${accuracy}% accuracy)` : "";
      return [
        `Squaredle #${input.puzzleNumber}${wordPart}`,
        `In ${formatDurationSeconds(input.score)}${accPart}`,
        "https://squaredle.app",
      ].join("\n");
    }

    case "cluesbysam": {
      const difficulty =
        typeof decoded.metadata.difficulty === "string"
          ? ` (${decoded.metadata.difficulty})`
          : "";
      const lessThanMinutes = decoded.metadata.lessThanMinutes;
      const timePhrase =
        typeof lessThanMinutes === "number"
          ? `in less than ${lessThanMinutes} ${lessThanMinutes === 1 ? "minute" : "minutes"}`
          : `in ${formatDurationSeconds(input.score)}`;
      return [
        `I solved the daily #CluesBySam, ${formatShortMonthOrdinalYear(input.puzzleDate)}${difficulty}, ${timePhrase}`,
        ...decoded.grid,
        "https://cluesbysam.com/",
      ].join("\n");
    }

    case "dailydozen": {
      const correct =
        typeof decoded.metadata.correct === "number"
          ? decoded.metadata.correct
          : 0;
      const doubleDips =
        typeof decoded.metadata.doubleDips === "number"
          ? decoded.metadata.doubleDips
          : 0;
      const timeSeconds =
        typeof decoded.metadata.timeSeconds === "number"
          ? decoded.metadata.timeSeconds
          : undefined;
      const correctLine =
        correct === 9 && doubleDips === 0 ? "Perfect" : `${correct} Correct`;
      const timeSuffix =
        timeSeconds !== undefined && timeSeconds > 0
          ? `, Time ${formatDurationSeconds(timeSeconds)}`
          : "";
      const padded = String(input.puzzleNumber).padStart(3, "0");
      return [
        "The Dozen: Daily Trivia",
        `Game ${padded}`,
        "",
        `Score: ${input.score}`,
        ...decoded.grid,
        `${correctLine}${timeSuffix}`,
        "",
        "dailydozentrivia.com",
      ].join("\n");
    }

    case "moviegrid": {
      const correct =
        typeof decoded.metadata.correct === "number"
          ? decoded.metadata.correct
          : 0;
      const dateStr = formatUsSlashDate(input.puzzleDate);
      return [
        `Movie Grid - ${dateStr}:`,
        "",
        `${correct}/9 Correct`,
        "",
        `Score: ${input.score}`,
        "",
        ...decoded.grid,
        "https://www.moviegrid.io",
      ].join("\n");
    }

    case "movietomovie": {
      const lines = ["Movie to Movie Challenge"];
      if (input.puzzleTitle) {
        lines.push(input.puzzleTitle);
      }
      lines.push(...decoded.grid, "https://movietomovie.com");
      return lines.join("\n");
    }

    case "boxofficegame": {
      const lines = ["boxofficega.me"];
      if (input.puzzleTitle) {
        lines.push(input.puzzleTitle);
      }
      lines.push(...decoded.grid, `🏆 ${input.score}`);
      return lines.join("\n");
    }

    case "cine2nerdle":
      return [
        `CineNerdle #${input.puzzleNumber}`,
        ...decoded.grid,
        `Final Score: ${decoded.summaryLabel}`,
        "",
        "www.cinenerdle.app",
      ].join("\n");

    case "spellcheck":
      return [
        `Spellcheck #${input.puzzleNumber}`,
        ...decoded.grid,
        "https://spellcheck.xyz",
      ].join("\n");

    case "puckdoku": {
      const correct =
        typeof decoded.metadata.correct === "number"
          ? decoded.metadata.correct
          : input.score;
      const trophy = correct === 9 ? "🏆" : "";
      const uniqLine =
        typeof decoded.metadata.uniqueness === "number"
          ? `${decoded.metadata.uniqueness} Uniqueness`
          : undefined;
      return [
        `Puckdoku Game ${input.puzzleNumber} - ${correct}/9${trophy}:`,
        "",
        ...(uniqLine ? [uniqLine] : []),
        ...decoded.grid,
        "",
        "https://www.puckdoku.com",
      ].join("\n");
    }

    case "foodguessr":
      return [
        `I got ${input.score.toLocaleString("en-US")} on the FoodGuessr Daily!`,
        "",
        ...decoded.grid,
        "",
        formatMonthDayYear(input.puzzleDate),
        "Play here: https://www.foodguessr.com/",
      ].join("\n");

    case "scrandle":
      return `${decoded.grid[0]} ${decoded.summaryLabel} | ${input.puzzleDate} | https://scrandle.com`;

    case "moreless":
      return [
        `More/Less #${input.puzzleNumber} — ${decoded.summaryLabel}`,
        "",
        ...decoded.grid,
        "",
        "https://lessgames.com/moreless",
      ].join("\n");

    case "thrice":
      return [
        `Thrice ${formatMonthDayYear(input.puzzleDate)}`,
        `Score: ${decoded.summaryLabel}`,
        "",
        decoded.grid[0] ?? "",
        "",
        "https://thrice.geekswhodrink.com",
      ].join("\n");

    case "disorderly": {
      const header = input.puzzleTitle
        ? `I just played Disorderly! - ${input.puzzleTitle}`
        : "I just played Disorderly!";
      return [
        header,
        "https://playdisorderly.com/",
        "",
        ...decoded.grid,
      ].join("\n");
    }

    case "juxtastat":
      return [
        `Juxtastat ${input.puzzleNumber} ${decoded.summaryLabel}`,
        "",
        decoded.grid[0] ?? "",
        "",
        "https://juxtastat.org",
      ].join("\n");

    case "angle": {
      const r2 =
        typeof decoded.metadata.round2Attempts === "number"
          ? ` · made it in ${decoded.metadata.round2Attempts}`
          : decoded.metadata.round2Failed === true
            ? " · not made"
            : "";
      return [
        `#Angle #${input.puzzleNumber} ${decoded.summaryLabel}${r2}`,
        ...decoded.grid,
        "https://www.angle.wtf",
      ].join("\n");
    }

    case "cutle":
      return `Cutle #${input.puzzleNumber}: ${decoded.grid[0] ?? decoded.summaryLabel} (${input.puzzleDate}) - https://pfiffel.com/cutle`;

    case "kindahardgolf": {
      const infuriating = decoded.metadata.infuriating === true;
      const baseTitle = `kindahard.golf #${input.puzzleNumber}`;
      const header = infuriating ? `🔥 ${baseTitle} 🔥` : baseTitle;
      return [
        header,
        "",
        `📝 ${input.score}`,
        "",
        ...decoded.grid,
        "",
        "https://kindahard.golf",
      ].join("\n");
    }

    case "halfsies":
      return [
        `halfsies no. ${input.puzzleNumber} · ${decoded.summaryLabel}`,
        decoded.grid[0] ?? "",
        "https://halfsies.dev",
      ].join("\n");

    case "stackdle": {
      const titleSuffix = input.puzzleTitle ? ` — ${input.puzzleTitle}` : "";
      return [
        `Stack five #${input.puzzleNumber} · ${input.puzzleDate}${titleSuffix}`,
        ...decoded.grid,
        "Your turn: https://stackdle.dev",
      ].join("\n");
    }

    case "flipsies":
      return [
        `flipsies no. ${input.puzzleNumber} · ${input.score} pts`,
        decoded.grid[0] ?? "",
        "https://www.flipsies.dev",
      ].join("\n");

    case "amountle":
      return decoded.grid.length > 0
        ? [
            `Amountle #${input.puzzleNumber} · ${decoded.summaryLabel}`,
            decoded.grid[0]!,
            "https://amountle.dev",
          ].join("\n")
        : [
            `⚔️ Amountle #${input.puzzleNumber} · ${decoded.summaryLabel}`,
            "https://amountle.dev",
          ].join("\n");

    case "powerscadle": {
      const total =
        typeof decoded.metadata.total === "number"
          ? decoded.metadata.total
          : input.maxScore || 10;
      const pct = total > 0 ? Math.round((input.score / total) * 100) : 0;
      const spaced = [...(decoded.grid[0] ?? "")].join(" ");
      return [
        `${formatUsSlashDate(input.puzzleDate)} Power Scadle Results:`,
        spaced,
        `Score: ${input.score} / ${total} (${pct}%)`,
        "Play at https://www.powerscadle.com",
      ].join("\n");
    }

    case "sizeitup": {
      const maxScore =
        typeof decoded.metadata.maxScore === "number"
          ? decoded.metadata.maxScore
          : input.maxScore || 500;
      return [
        "Size It Up",
        `#${input.puzzleNumber}`,
        "",
        `Score: ${input.score}/${maxScore}`,
        "",
        ...decoded.grid,
        "",
        "https://magnitudle.com/size-it-up",
      ].join("\n");
    }

    case "fridgle": {
      const hard = decoded.metadata.hard === true;
      const poem = input.puzzleTitle || "Daily magnet poem";
      return [
        `“${poem}”`,
        "",
        `— #fridgle ${input.puzzleNumber}${hard ? " (hard)" : ""}`,
        "https://fridgle.net",
      ].join("\n");
    }

    case "songless": {
      const total = input.maxScore || 5;
      if (decoded.grid.length > 1) {
        return [
          `Songless #${input.puzzleNumber}`,
          "",
          ...decoded.grid,
          "",
          "Play Today's Game: https://less.gg/songless",
        ].join("\n");
      }
      const category = input.puzzleTitle || "Top Hits";
      if (!input.won) {
        return [
          `I couldn't find the ${category} song 💀 [Songless #${input.puzzleNumber}]`,
          "",
          decoded.grid[0] ?? "",
          "",
          "Play Today's Game: https://less.gg/songless",
        ].join("\n");
      }
      const times = [0.1, 0.5, 2, 8, 15];
      const emojis = ["🤯", "🥳", "😎", "🤩", "🎱", "😅"];
      const idx = Math.max(0, Math.min(total - 1, input.score - 1));
      const sec = times[idx] ?? 15;
      const emoji = emojis[idx] ?? "😅";
      return [
        `I found the ${category} song in ${sec} seconds ${emoji} [Songless #${input.puzzleNumber}]`,
        "",
        decoded.grid[0] ?? "",
        "",
        "Play Today's Game: https://less.gg/songless",
      ].join("\n");
    }

    case "21dle": {
      const lines = [`21dle #${input.puzzleNumber}`, decoded.summaryLabel];
      if (decoded.grid.length > 0) {
        lines.push("", ...decoded.grid);
      }
      lines.push("", `play at: https://21dle.com/game/${input.puzzleDate}`);
      return lines.join("\n");
    }

    case "daybrix": {
      const dateStr = formatDaybrixShareDate(input.puzzleDate);
      const line = input.won
        ? `🧱 #DayBrix for ${dateStr}: 🌟100% in ${input.score.toFixed(1)} seconds`
        : `🧱 #DayBrix for ${dateStr}: ${Math.round(Number(decoded.metadata?.percent ?? input.score))}% complete`;
      return `${line}\nhttps://vole.wtf/daybrix/`;
    }

    case "minigolfle": {
      const holes = decoded.metadata?.holes;
      const strokeLine =
        Array.isArray(holes) && holes.length === 3
          ? `${holes.join(" + ")} = ${input.score} STROKES`
          : `${input.score} STROKES`;
      return `MINIGOLFLE #${input.puzzleNumber}\n${strokeLine}\n\nhttps://minigolfle.com`;
    }

    case "puttday": {
      const lines = [`putt.day #${input.puzzleNumber} ⛳ ${decoded.summaryLabel}`];
      if (decoded.grid[0]) lines.push(decoded.grid[0]);
      lines.push(input.score <= 1 ? "Can you match it?" : `Can you beat ${input.score}?`);
      lines.push("https://putt.day");
      return lines.join("\n");
    }

    case "puttsies": {
      const lines = [`Puttsies No. ${input.puzzleNumber} · ${decoded.summaryLabel}`];
      if (decoded.grid[0]) lines.push(decoded.grid[0]);
      lines.push("https://puttsies.dev");
      return lines.join("\n");
    }

    case "squishybilliards": {
      const first = decoded.metadata?.firstAttempt === true ? " ☀️" : "";
      const shotWord = input.score === 1 ? "shot" : "shots";
      return `🎱 Squishy Billiards #${input.puzzleNumber}${first}\nCleared in ${input.score} ${shotWord}\n\nhttps://squishybilliards.com`;
    }

    case "tiltanic": {
      const word = input.score === 1 ? "gate" : "gates";
      return `I passed ${input.score} ${word} on Tiltanic course #${input.puzzleNumber}.\nCan you pass ${input.score + 1}?\nhttps://tiltanic.com/`;
    }

    case "umpscount": {
      const dateStr = formatUmpscountDate(input.puzzleDate);
      const badge = String(decoded.metadata?.badge ?? "🏆");
      return `⚾ Ump's Count · ${dateStr}\n${badge} ${decoded.summaryLabel}\n${decoded.grid[0] ?? ""}\n\nhttps://umpscount.com`;
    }

    case "wantedle": {
      const diff = String(decoded.metadata?.difficulty ?? "Daily");
      return `WANTEDLE #${input.puzzleNumber} - ${diff}\n${input.score.toFixed(1)}s\n\nhttps://wantedle.com`;
    }

    case "enchantworldle": {
      const lines = [
        `Enchant Worldle #${input.puzzleNumber} ${decoded.summaryLabel}`,
        "https://enchantworldle.com",
      ];
      if (decoded.grid.length > 0) lines.push("", ...decoded.grid);
      return lines.join("\n");
    }

    case "mahjonghandle": {
      const lines = [
        `Mahjong Handle ${input.puzzleNumber} ${decoded.summaryLabel}`,
        "https://mahjong-handle.update.sh/",
      ];
      if (decoded.grid.length > 0) lines.push("", ...decoded.grid);
      return lines.join("\n");
    }

    case "pokle": {
      const lines = [`#Pokle #${input.puzzleNumber}`, ...decoded.grid, "poklegame.com"];
      return lines.join("\n");
    }

    case "chessle": {
      const diff = decoded.metadata?.difficulty === "Expert" ? "Expert" : "Normal";
      const scoreText = input.won ? `${input.score}/6` : "X/6";
      const lines = [`Chessle ${input.puzzleNumber} (${diff}) ${scoreText}`];
      if (decoded.grid.length > 0) lines.push("", ...decoded.grid);
      lines.push("https://jackli.gg/chessle");
      return lines.join("\n");
    }

    case "chessguessr": {
      const lines = [`Chessguessr #${input.puzzleNumber} ${decoded.summaryLabel}`];
      if (decoded.grid.length > 0) lines.push("", ...decoded.grid);
      lines.push("", "https://chessguessr.com");
      return lines.join("\n");
    }

    case "matle": {
      const head = input.won
        ? `I solved MATLE #${input.puzzleNumber} in ${decoded.summaryLabel} attempts! ♟️`
        : `MATLE #${input.puzzleNumber} ${decoded.summaryLabel}`;
      const lines = [head];
      if (decoded.grid[0]) lines.push(decoded.grid[0]);
      lines.push("https://www.matle.io");
      return lines.join("\n");
    }

    case "chesscomdaily": {
      const hearts = decoded.grid[0] ? `${decoded.grid[0]} ` : "";
      return `I solved the Chess.com Daily Puzzle! ${input.puzzleDate}\nScore: ${hearts}(${decoded.summaryLabel})\nhttps://www.chess.com/puzzle/daily`;
    }

    case "echochess": {
      const stars = decoded.grid[0] ?? "⭐☆☆";
      const tries = Number(decoded.metadata?.tries ?? 1);
      return `ECHO CHESS\nDaily Classic ${input.puzzleDate}\n\n${stars}\n\n${tries} ${tries === 1 ? "try" : "tries"}\n${input.score} ${input.score === 1 ? "move" : "moves"}\n\nhttps://echochess.com`;
    }

    case "ronin":
      return `I completed #Ronin #${input.puzzleNumber} https://www.andrewt.net/puzzles/ronin`;

    case "colorfle": {
      const hard = decoded.metadata?.hardMode === true ? " (Hard mode)" : "";
      const lines = [`Colorfle ${input.puzzleNumber}${hard} ${decoded.summaryLabel}`];
      if (decoded.grid.length > 0) lines.push(...decoded.grid);
      return lines.join("\n");
    }

    case "chroma": {
      const marks = String(decoded.metadata?.marks ?? "");
      const rows = [...marks].map(
        (c, i) => `${c === "G" ? "✅" : "❌"} Color ${i + 1}`,
      );
      return `#Chroma\nChallenge ${input.puzzleNumber}\n\n${rows.join("\n")}`;
    }

    case "crayondle": {
      return `🖍️ Crayondle ${input.puzzleDate}\n${input.puzzleTitle || "Daily Crayon"}\n${decoded.grid[0] ?? `${input.score}%`}\nhttps://www.crayondle.com`;
    }

    case "hexcodle": {
      const guesses = decoded.metadata?.guesses;
      const head =
        input.won && typeof guesses === "number"
          ? `I got Hexcodle #${input.puzzleNumber} in ${guesses}! Score: ${input.score}%`
          : `I didn't get Hexcodle #${input.puzzleNumber} :( Score: ${input.score}%`;
      return `${head}\n\nhttps://hexcodle.com`;
    }

    case "hexcodlemini": {
      const guesses = decoded.metadata?.guesses;
      const head =
        input.won && typeof guesses === "number"
          ? `I got Hexcodle Mini #${input.puzzleNumber} in ${guesses}! Score: ${input.score}%`
          : `I didn't get Hexcodle Mini #${input.puzzleNumber} :( Score: ${input.score}%`;
      return `${head}\n\nhttps://hexcodle.com/mini`;
    }

    case "colordle":
      return `Colordle ${input.puzzleNumber}:\nI got the color in ${input.score}!\nhttps://colordle.ryantanen.com`;

    case "spellify": {
      const mode = decoded.metadata?.hardMode === true ? " Hard Mode" : "";
      const url = decoded.metadata?.hardMode === true
        ? "https://edhrec.com/games/spellify/hard"
        : "https://edhrec.com/games/spellify";
      return `Spellify${mode} ${input.puzzleNumber}\n${decoded.grid[0] ?? ""}\n${url}`;
    }

    case "sudoker":
      return `My Sudoker run - ${input.score.toFixed(2)}%\nTry it at https://sudoker.io?seed=${input.puzzleDate}`;

    case "dialedcolor": {
      const maxScore = input.maxScore || 50;
      const scoreStr = input.score.toFixed(2);
      return `Color Daily — ${formatDialedShortDate(input.puzzleDate)}\n${scoreStr}/${maxScore} ${decoded.grid[0] ?? ""}\nhttps://dialed.gg/color?d=1&s=${scoreStr}`;
    }

    case "dialedcolor2": {
      const maxScore = input.maxScore || 50;
      const scoreStr = input.score.toFixed(2);
      return `Color2 Daily — ${formatDialedShortDate(input.puzzleDate)}\n${scoreStr}/${maxScore} ${decoded.grid[0] ?? ""}\nhttps://dialed.gg/color2?d=1&s=${scoreStr}`;
    }

    case "dialedsound": {
      const maxScore = input.maxScore || 50;
      const scoreStr = input.score.toFixed(2);
      return `Sound Daily — ${formatDialedShortDate(input.puzzleDate)}\n${scoreStr}/${maxScore} ${decoded.grid[0] ?? ""}\nhttps://dialed.gg/sound?d=1&s=${scoreStr}`;
    }

    case "dialedtime": {
      const maxScore = input.maxScore || 50;
      const scoreStr = input.score.toFixed(2);
      return `Time Daily — ${formatDialedShortDate(input.puzzleDate)}\n${scoreStr}/${maxScore} ${decoded.grid[0] ?? ""}\nhttps://dialed.gg/time?d=1&s=${scoreStr}`;
    }

    case "estimania": {
      const title = input.puzzleTitle ? ` — ${input.puzzleTitle}` : "";
      const emoji = String(decoded.metadata?.emoji ?? "🎯");
      return `Estimania ${input.puzzleDate}${title}\n\n${decoded.grid.join("\n")}\n\nTotal: ${input.score}/${input.maxScore || 500} ${emoji}\n\nThink you can beat ${input.score}? https://estimania.app`;
    }

    case "factual":
      return `www.playfactual.com ${formatFactualMonthDay(input.puzzleDate)}\n${decoded.grid[0] ?? ""}\nFinal score: ${input.score}`;

    case "farout": {
      const emoji = String(decoded.metadata?.emoji ?? "🎯");
      return `🎯 FAR OUT — ${formatFarOutShortDate(input.puzzleDate)}\n${decoded.grid.join("\n")}\nScore: ${input.score}/100 ${emoji}\n\nPlay at\nhttps://www.faroutquiz.com`;
    }

    case "guesstheangle":
      return `#GuessTheAngle #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\nhttps://GuessTheAngle.wtf`;

    case "guessthehouse":
      return `#GuessTheHouse #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\nhttps://GuessThe.House`;

    case "moneyline":
      return `💸 Moneyline #${input.puzzleNumber}\n${input.score}/${input.maxScore || 1000}\n\n${decoded.grid[0] ?? ""}\n\nhttps://www.fromthethink.com/moneyline`;

    case "packle": {
      const [, mm, dd] = input.puzzleDate.split("-");
      return `Packle ${mm}/${dd} ${decoded.grid[0] ?? ""}`;
    }

    case "pernight":
      return `PER NIGHT #${input.puzzleNumber} — ${decoded.summaryLabel}\n${decoded.grid[0] ?? ""}\npernight.app`;

    case "timingle":
      return `Timingle #${input.puzzleNumber}\n${decoded.grid[0] ?? ""}\n\nhttps://www.timingle.com`;

    case "chartle": {
      const title = input.puzzleTitle ? `: ${input.puzzleTitle}` : "";
      const status = input.won
        ? `Guessed in ${input.score} ${input.score === 1 ? "try" : "tries"}`
        : "Failed to guess";
      return `📈 Chartle for ${formatFullMonthDayYear(input.puzzleDate).replace(/ (\d{4})$/, ", $1")}${title}\n\n${status}\n${decoded.grid[0] ?? ""}\n\nPlay at https://chartle.cc`;
    }

    case "energle":
      return `Energle ⚡ #${input.puzzleNumber} ${decoded.summaryLabel} ${decoded.grid[0] ?? ""} https://energle.org`;

    case "electle":
      return `🏛️ Electle #${input.puzzleNumber}\n\n${decoded.grid.join("\n")}\n\nPlay at: https://electle.fun\n#electle`;

    case "flagle":
      return `#Flagle #${input.puzzleNumber} (${formatDotDate(input.puzzleDate)}) ${decoded.summaryLabel}\n${decoded.grid.join("\n")}\nhttps://www.flagle.io`;

    case "globeiku":
      return `Globeiku #${input.puzzleNumber} ${decoded.summaryLabel} ${decoded.grid[0] ?? ""} https://www.globeiku.com`;

    case "headline":
      return `🗺️ Headline #${input.puzzleNumber}\n${decoded.summaryLabel}\n\n${decoded.grid.join("\n")}\n\nhttps://www.fromthethink.com/headline`;

    case "globehoppr": {
      const m = decoded.metadata ?? {};
      return `GlobeHoppr Daily #${input.puzzleNumber}\n${decoded.grid[0] ?? ""}\nJumps: ${m.jumps ?? input.score} | Missed Guesses: ${m.misses ?? 0} | Hints: ${m.hints ?? 0}\nOverall Score: ${input.score} | Shortest Route: ${m.shortest ?? input.score}\nCan you beat my route?\n\nhttps://globehoppr.com/?d=${input.puzzleDate}`;
    }

    case "guessthechain": {
      const clues = Number(decoded.metadata?.clues ?? 0);
      const clueLine = clues ? `💡 ${clues} ${clues === 1 ? "clue" : "clues"} used` : "💡 No clues used";
      return `Guess the Chain #${input.puzzleNumber} ${decoded.summaryLabel}\n${clueLine}\n${decoded.grid[0] ?? ""}\nhttps://guessthechain.com`;
    }

    case "geoconnections":
      return `GeoConnections #${input.puzzleNumber}\n${decoded.grid.join("\n")}\nhttps://geoconnections.net/s/${input.puzzleNumber}`;

    case "landmarkd": {
      const sec = Number(decoded.metadata?.seconds ?? 0);
      const mins = Math.floor(sec / 60);
      const rem = String(sec % 60).padStart(2, "0");
      const scoreTag = input.won ? `${input.score}/5` : "X/5";
      return `🏛️ Landmarkd #${input.puzzleNumber}\n${scoreTag} • ⏱️ ${mins}:${rem}\n${decoded.grid[0] ?? ""}\n\nPlay at: https://landmarkdgame.com`;
    }

    case "seadle":
      return `Seadle #${input.puzzleNumber} - ${input.score} ${input.score === 1 ? "guess" : "guesses"}\n\n${decoded.grid[0] ?? ""}\n\nhttps://seadle.muhashi.com/`;

    case "locatle": {
      const guesses = Number(decoded.metadata?.guesses ?? input.score);
      const head = input.won
        ? `Locatle #${input.puzzleNumber} with ${guesses === 1 ? "1 guess" : `${guesses} guesses`}.`
        : `Locatle #${input.puzzleNumber}. Game was lost.`;
      return `${head}\n${decoded.grid.join("\n")}\nhttps://locatle.strct.net`;
    }

    case "maptap": {
      const anti = decoded.metadata?.antipode === true ? " Antipode!" : "";
      return `www.maptap.gg ${formatMapTapMonthDay(input.puzzleDate)}\n${decoded.grid[0] ?? ""}\nFinal score: ${input.score}${anti}`;
    }

    case "neighborle": {
      const hard = decoded.metadata?.hardMode === true ? " 💪" : "";
      const country = input.puzzleTitle || "World";
      const verdict = input.won ? "Solved 🏆" : "Missed it ❌";
      return `🌍 #Neighborle${hard} · ${formatNeighborleDayMon(input.puzzleDate)} · ${country}\n${verdict}\n${decoded.grid[0] ?? ""}\nhttps://neighborle.com/`;
    }

    case "platedle":
      return `Platedle #${input.puzzleNumber} 🚘 ${decoded.summaryLabel}\n${decoded.grid[0] ?? ""}\nhttps://platedle.day/`;

    case "satle":
      return `🛰Satle #${input.puzzleNumber} ${input.won ? input.score : 6}/6\n${decoded.grid[0] ?? ""}\nhttps://satle.ca/s`;

    case "wheretaken": {
      const modeTag = decoded.metadata?.difficulty === "hard"
        ? "#HardMode"
        : decoded.metadata?.difficulty === "veryhard"
          ? "#ExpertMode"
          : "";
      const [y, m, d] = input.puzzleDate.split("-");
      const dateDot = y && m && d ? `${d}.${m}.${y}` : input.puzzleDate;
      return `📷 #WhereTaken🌎 #${input.puzzleNumber} (${dateDot}) ${decoded.summaryLabel}${modeTag}\n${decoded.grid.join("\n")}\n\nhttps://wheretaken.teuteuf.fr`;
    }

    case "wheretakenusa": {
      const modeTag = decoded.metadata?.difficulty === "hard"
        ? "#HardMode"
        : decoded.metadata?.difficulty === "veryhard"
          ? "#ExpertMode"
          : "";
      const [y, m, d] = input.puzzleDate.split("-");
      const dateDot = y && m && d ? `${d}.${m}.${y}` : input.puzzleDate;
      return `📷 #WhereTaken🇺🇸 #${input.puzzleNumber} (${dateDot}) ${decoded.summaryLabel}${modeTag}\n${decoded.grid.join("\n")}\n\nhttps://wheretakenusa.teuteuf.fr`;
    }

    case "viewdle": {
      const clues = Number(decoded.metadata?.clues ?? 0);
      const scoreStr = input.won ? `${input.score}/6` : "X/6";
      return `Viewdle ${formatViewdleUsDate(input.puzzleDate)}\n🔥 Streak: 1\n${scoreStr} (Clues: ${clues})\n${decoded.grid[0] ?? ""}\nhttps://viewdle.org`;
    }

    case "vexle": {
      const country = input.puzzleTitle || "Daily Flag";
      return `Vexle #${input.puzzleNumber} · ${country} ${decoded.summaryLabel}\n${decoded.grid.join("\n")}\n\nvexle.org`;
    }

    case "ripple": {
      const hint = decoded.metadata?.hintUsed === true ? " 💡" : "";
      return `Ripple #${input.puzzleNumber} 🌊\n${decoded.grid.join("\n")}\nScore: ${input.score} points${hint}\n\nPlay at: https://ripplegame.app`;
    }

    case "chrono": {
      const medal = input.won ? ["🥇", "🥈", "🥉"][input.score - 1] ?? "😬" : "😬";
      const sec = Number(decoded.metadata?.seconds ?? 0).toFixed(1);
      return `${medal} CHRONO  #${input.puzzleNumber}\n\n${decoded.grid.join("\n")}\n\n⏱: ${sec}\n🔥: 1\nhttps://chrono.quest`;
    }

    case "dailyheadlines":
      return `📰 www.daily-headlines.com 📰\n${formatDailyHeadlinesMonthDay(input.puzzleDate)}\n${decoded.grid[0] ?? ""}\nFinal score: ${input.score.toLocaleString("en-US")}`;

    case "dailyakari":
      return `Daily Akari 😊 ${input.puzzleNumber}\n${input.puzzleDate}\n${decoded.grid[0] ?? ""}\nhttps://dailyakari.com/`;

    case "timelinegame":
      return `⌛ TimeLine Game - ${formatTimeLineUsDate(input.puzzleDate)}\n\n${decoded.grid[0] ?? ""}\n\nCan you beat my score? Play now at playtimeline.com!`;

    case "clueraider": {
      const relic = input.puzzleTitle || "Daily Relic";
      return `Clue Raider #${input.puzzleNumber} solved\nRelic recovered : ${relic}\n\n${decoded.grid[0] ?? ""}\n\nhttps://clueraider.com`;
    }

    case "dothopper": {
      const pro = decoded.metadata?.proMode === true ? "\nPro mode — no Undo" : "";
      const tries = typeof decoded.metadata?.tries === "number" && decoded.metadata.tries > 0
        ? `\nTries: ${decoded.metadata.tries}`
        : "";
      const rankLine = input.puzzleTitle
        ? input.puzzleTitle === "Genius"
          ? "I got Genius. Can you?\n"
          : `I got ${input.puzzleTitle}. Can you beat it?\n`
        : "";
      return `${rankLine}Dot Hopper — ${formatDotHopperDate(input.puzzleDate)}\n${decoded.grid.join("\n")}${pro}${tries}\nhttps://dothopper.com/?ref=share#/play/${input.puzzleNumber}`;
    }

    case "numble":
      return `#numble${input.puzzleNumber} ${input.won ? input.score : "X"}/5\n${decoded.grid.join("\n")}\nwafflegame.net/numberwaffle`;

    case "kuromasu": {
      const sec = Math.max(0, Math.round(input.score));
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      const v = `${m ? `${m} minute${m !== 1 ? "s" : ""}, ` : ""}${s} second${s !== 1 ? "s" : ""}`;
      return `Kuromasu Small #${input.puzzleNumber}\nFinal score: ${decoded.grid[0] ?? ""}\nTime: ${v}!\nhttps://nibble.games/kuromasu/kuromasu-small.html`;
    }

    case "mazele":
      return `Mazele ${input.puzzleNumber} ${decoded.summaryLabel}\n\n${decoded.grid.join("\n")}\n\nhttps://mazele.io/`;

    case "oneuppuzzle":
      return `I solved One Up #${input.puzzleNumber} in ${decoded.summaryLabel}. Can you beat me?\nhttps://oneuppuzzle.com/`;

    case "parlorbox":
      return `Parlor Box #${input.puzzleNumber}\n${decoded.grid[0] ?? ""}\nhttps://parlorbox.com`;

    case "queensweep": {
      const m = Number(decoded.metadata?.mistakes ?? 0);
      const rating = m === 0 ? "Perfect!" : m <= 2 ? "Excellent!" : m <= 5 ? "Great!" : "Victory!";
      const sec = Math.max(0, Math.round(input.score));
      const mm = Math.floor(sec / 60);
      const ss = String(sec % 60).padStart(2, "0");
      return `${rating} QueenSweep #${input.puzzleNumber}\n\n⏱️ ${mm}:${ss}\n❌ ${m} ${m === 1 ? "mistake" : "mistakes"}\n\nhttps://playqueensweep.com/s/${input.puzzleNumber}-${sec}-${m}-${input.puzzleDate}`;
    }

    case "regexle": {
      const sec = Math.max(0, Math.round(input.score));
      const mm = Math.floor(sec / 60);
      const ss = String(sec % 60).padStart(2, "0");
      const hints = Number(decoded.metadata?.hints ?? 0);
      return `regexle.com #${input.puzzleNumber} \nTime: ${mm}:${ss}\nHints: ${hints}\n\n${decoded.grid.join("\n")}`;
    }

    case "equations": {
      const phrase = input.puzzleTitle || "Nice job!";
      return `Equations puzzle #${input.puzzleNumber}\n${phrase}\n${decoded.grid.join("\n")}`;
    }

    case "mathler": {
      const result = input.won ? `${input.score}/6` : "So close!";
      return `Mathler #${input.puzzleNumber} — ${result}\n\n${decoded.grid.join("\n")}\n\nCan you beat me? mathler.com`;
    }

    case "ophex": {
      const undos = decoded.metadata?.undos;
      const suffix =
        typeof undos === "number"
          ? undos === 0
            ? " with no undos"
            : undos === 1
              ? " with 1 undo"
              : ` with ${undos} undos`
          : "";
      return `I completed #Ophex #${input.puzzleNumber}${suffix}\n\nhttps://www.andrewt.net/puzzles/ophex`;
    }

    case "numblewtf":
      return `Numble #${input.puzzleNumber}\n${decoded.grid.join("\n")}\nhttps://numble.wtf\n`;

    case "tally":
      return `🔟 #Tally #${input.puzzleNumber}\n${decoded.grid.join("\n")}\nTry it yourself at: https://www.tally-game.com`;

    case "mentle": {
      const timeSec =
        typeof decoded.metadata?.timeSeconds === "number"
          ? decoded.metadata.timeSeconds
          : 0;
      const letter =
        typeof decoded.metadata?.letter === "string"
          ? decoded.metadata.letter
          : "—";
      const mins = Math.floor(timeSec / 60);
      const secs = String(timeSec % 60).padStart(2, "0");
      return `Mentle No. ${input.puzzleNumber}\n${mins}:${secs} · ${letter} (${input.score}%)\n\n${decoded.grid.join("\n")}\n\nhttps://mentle.gg`;
    }

    case "guessthemovie":
      return `#GuessTheMovie #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\nhttps://GuessTheMovie.Name`;

    case "flickle":
      return `#Flickle #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\nhttps://flickle.app/`;

    case "gifflefriends":
      return `#gifflefriends${input.puzzleNumber} ☕ ${input.won ? input.score : "X"}/6\n\n${decoded.grid[0] ?? ""}\n\ngiffle.com/friends`;

    case "gifflesimpsons":
      return `#gifflesimpsons${input.puzzleNumber} 🍩 ${input.won ? input.score : "X"}/6\n\n${decoded.grid[0] ?? ""}\n\ngiffle.com/simpsons`;

    case "moviepyramid": {
      const [y, m, d] = input.puzzleDate.split("-");
      const dateStr = y && m && d ? `${m}/${d}/${y}` : input.puzzleDate;
      const correct = decoded.metadata?.correct ?? 0;
      return `Movie Pyramid - ${dateStr}:\n\n${correct}/10 Correct\n\nScore: ${input.score}\n\n${decoded.grid.join("\n")}\n\nhttps://www.moviepyramid.io`;
    }

    case "moviesnake": {
      const [y, m, d] = input.puzzleDate.split("-");
      const dateStr = y && m && d ? `${m}/${d}/${y}` : input.puzzleDate;
      const correct = decoded.metadata?.correct ?? 0;
      return `Movie Snake - ${dateStr}:\n\n${correct}/9 Correct\n\nScore: ${input.score}\n\n${decoded.grid[0] ?? ""}\n\nhttps://www.moviesnake.io`;
    }

    case "wonderhop": {
      const mode = decoded.metadata?.mode;
      const modeHeaders: Record<string, string> = {
        c: "☁️ Sky",
        a: "🌊 Abyss",
        p: "⏳ Past",
        f: "🔮 Future",
      };
      const header =
        typeof mode === "string" && modeHeaders[mode]
          ? `Wonderhop #${input.puzzleNumber} · ${modeHeaders[mode]} ${input.score}/${input.maxScore}`
          : `Wonderhop #${input.puzzleNumber} · ${input.score}/${input.maxScore}`;
      return `${header}\n${decoded.grid.join("\n")}\nCan you beat it? https://wonderhop.io/?defi=${input.puzzleNumber}`;
    }

    case "guesstheaudio":
      return `#GuessTheAudio #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\nhttps://GuessTheAudio.com`;

    case "heardledaily":
      return `Heardle • ${input.puzzleDate}\n${decoded.summaryLabel}\n${decoded.grid[0] ?? ""}\n\nhttps://www.heardle.info/daily/\n#Heardle`;

    case "heardlekpop": {
      const modeLabel =
        decoded.metadata.mode === "classic"
          ? " · 🎵 Classic"
          : decoded.metadata.mode === "hook"
            ? " · 🎤 Hook"
            : "";
      const customLabel =
        decoded.metadata.customTiming === true ? " · ⏱️ Custom" : "";
      return `Heardle K-Pop! #${input.puzzleNumber}${modeLabel}${customLabel}\n\n${decoded.grid[0] ?? ""}\n\n#Heardle #kpop #k-pop\n\nhttps://kpop.heardledecades.com`;
    }

    case "heardletvthemes":
      return `Heardle TV Themes #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\n#Heardle #TVThemes #Music\n\nhttps://tv.heardledecades.xyz`;

    case "lyricle":
      return `#Lyricle #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\nGuess the song by lyrics in this fun, daily challenge!\n\nhttps://lyricle.app`;

    case "musicle": {
      const hard = decoded.metadata.hardMode === true ? " [🔥]" : "";
      return `Musicle / Daily #${input.puzzleNumber} (${input.score}/3)${hard}\n\n${decoded.grid[0] ?? ""}\n\nhttps://musicle.app`;
    }

    case "musicvidle":
      return `#MusicVidle ${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\n▶️ play at MusicVidle.com`;

    case "perfectpitchpuzzle": {
      const modePart =
        decoded.metadata.difficulty === "hard" ? " in HARD mode" : "";
      const inst = String(decoded.metadata.instrument ?? "Piano 🎹");
      const medal = decoded.metadata.noHints === true ? "🏅" : "";
      const first = input.won && input.score === 1 ? "🥇" : "";
      return `Perfect Pitch Puzzle - Song #${input.puzzleNumber} ${decoded.summaryLabel}${modePart} - ${inst} 🎵 ${medal}${first}\n${decoded.grid.join("\n")}`;
    }

    case "reheardle":
      return `ReHeardle original #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\n#ReHeardle @ReHeardle\n\nhttps://reheardle.com`;

    case "reheardlevg":
      return `ReHeardle videogames #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\n#ReHeardle #ReHeardleVideoGames @ReHeardle\n\nhttps://reheardle.com/videogames`;

    case "riffdle": {
      const level = Number(decoded.metadata.level ?? 1);
      const chilis = "🌶️".repeat(Math.min(3, Math.max(1, level)));
      const attempts = Number(decoded.metadata.attempts ?? input.score);
      const clues = Number(decoded.metadata.clues ?? 0);
      const attemptsText =
        attempts === 1 ? "1 attempt" : `${attempts} attempts`;
      const clueText =
        clues === 0 ? "No clues" : clues === 1 ? "1 clue" : `${clues} clues`;
      return `Riffdle #${input.puzzleNumber}\nlvl: ${chilis}\n\n${input.won ? "Solved" : "Missed"} ${attemptsText} · ${clueText}\n\n${decoded.grid.join("\n")}\n\nhttps://www.synthia.space/riffdle`;
    }

    case "songswipe": {
      const blurry = decoded.metadata.blurryCover === true ? " 🙈" : "";
      const lives = Math.min(
        3,
        Math.max(0, Number(decoded.metadata.lives ?? 0)),
      );
      const hearts = `${"❤️".repeat(lives)}${"💔".repeat(3 - lives)}`;
      return `#Songswipe #${input.puzzleNumber}${blurry}\n${decoded.grid.join("\n")}\n${hearts} - ${input.score}/10`;
    }

    case "swiftle": {
      const hard = decoded.metadata.hardMode === true ? "🎯 Hard Mode\n" : "";
      return `Swiftle #${input.puzzleNumber}\n\n${hard}${decoded.grid[0] ?? ""}\n\nhttps://techyonic.co/swiftle`;
    }

    case "tuneguessr":
      return `🎵 TuneGuessr #${input.puzzleNumber} ${decoded.summaryLabel}\n${decoded.grid.join("\n")}\ntuneguessr.net`;

    case "vgbandle":
      return `VGBandle #${input.puzzleNumber} ${decoded.summaryLabel}\n${decoded.grid[0] ?? ""}\n#VGBandle #Bandle #Wordle\n\nhttps://vgbandle.app/`;

    case "disordle": {
      const level = String(decoded.metadata.level ?? "Warm");
      return `Disordle #${input.puzzleNumber} [EASY]\n🧠 ${level} (${input.score}%)\n${decoded.grid.join("\n")}\ndisordle.com`;
    }

    case "doctordle":
      return `Doctordle #${input.puzzleNumber}\n${decoded.grid[0] ?? ""}\n\nhttps://doctordle.org`;

    case "dogdle":
      return `DOGDLE #${input.puzzleNumber}\n${input.won ? `Won in ${input.score}` : "Lost"}\n${decoded.grid.join("\n")}\ndogdle.org/?s=share`;

    case "poopguessr":
      return `💩 Poopguessr #${input.puzzleNumber} ${decoded.summaryLabel}\n${decoded.grid.join("\n")}\nhttps://poopguessr.com/`;

    case "radiordle":
      return `🩻 Radiordle Day ${input.puzzleNumber} ${decoded.summaryLabel}\n${decoded.grid[0] ?? ""}\nhttps://radiordle.org`;

    case "celtix":
      return `I completed #Celtix ${input.puzzleNumber} using ${input.score} ${input.score === 1 ? "wall" : "walls"}.\n\nhttp://www.andrewt.net/puzzles/celtix?p=${input.puzzleNumber}`;

    case "dailysalami": {
      const [y, m, d] = input.puzzleDate.split("-").map(Number);
      const label = new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString(
        "en-US",
        { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" },
      );
      const maxScore = Number(decoded.metadata.maxScore ?? 4);
      const line = input.won
        ? `Solved on turn ${input.score}/${maxScore}`
        : `Out of turns - ${maxScore}/${maxScore}`;
      return `Daily Salami · ${label}\n${line}\n${decoded.grid[0] ?? ""}\nhttps://dailysalami.com`;
    }

    case "dialedshape": {
      const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const [, m, d] = input.puzzleDate.split("-").map(Number);
      const label = `${MONTHS[(m ?? 1) - 1] ?? "Jan"} ${d ?? 1}`;
      return `Shape Daily — ${label}\n${decoded.summaryLabel} ${decoded.grid[0] ?? ""}\nhttps://dialed.gg/shape`;
    }

    case "lawndle":
      return `Lawndle #${input.puzzleNumber}\n${decoded.grid[0] ?? ""}\nhttps://johalloran.dev/lawndle/`;

    case "mowkoban":
      return `Mowkoban ${input.puzzleDate}\n${decoded.grid[0] ?? ""}\nhttps://mowkoban.com/?s=share`;

    case "carom":
      return `Carom #${input.puzzleNumber}\n${decoded.grid[0] ?? ""}\n\nhttps://nerdcube.games/carom`;

    case "numbercrunch":
      return `Number Crunch #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\nPlay now: https://numbercrunch.fun`;

    case "luckle":
      return `Luckle Daily — ${input.puzzleDate} 🎲\n${decoded.grid.join("\n")}\nhttps://luckle.org/`;

    case "petguessr":
      return `PetGuessr #${input.puzzleNumber} — ${input.score}/10\n${decoded.grid.join("\n")}\nhttps://petguessr.com`;

    case "chrononba": {
      const medal = input.won ? ["🥇", "🥈", "🥉"][input.score - 1] ?? "😬" : "😬";
      const sec = Number(decoded.metadata?.seconds ?? 0).toFixed(1);
      return `${medal} CHRONO: BASKETBALL 🏈  #${input.puzzleNumber}\n\n${decoded.grid.join("\n")}\n\n⏱: ${sec}\n🔥: 1\nhttps://nfl.chrono.quest`;
    }

    case "chrononfl": {
      const medal = input.won ? ["🥇", "🥈", "🥉"][input.score - 1] ?? "😬" : "😬";
      const sec = Number(decoded.metadata?.seconds ?? 0).toFixed(1);
      return `${medal} CHRONO: NFL 🏈  #${input.puzzleNumber}\n\n${decoded.grid.join("\n")}\n\n⏱: ${sec}\n🔥: 1\nhttps://nfl.chrono.quest`;
    }

    case "factlesports": {
      const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const [y, m, d] = input.puzzleDate.split("-").map(Number);
      const label = `${MONTHS[(m ?? 1) - 1] ?? "Jan"} ${d ?? 1}, ${y ?? 2026}`;
      return `Factle Sports @FOS ${label}\n${decoded.grid.join("\n")}\nhttps://frontofficesports.com/trivia/factle-sports/`;
    }

    case "icalledgame": {
      const roundLines = decoded.grid.slice(0, 6);
      const pctLine = decoded.grid[6] ?? "Percentile Rank: 0.00";
      return `🔥🏀 I CALLED GAME 🏀 #${input.puzzleNumber}\nScore: ${input.score}/1000\n${roundLines.join("\n")}\n\n${pctLine}\n\n@hoopgrids / icalledgame.hoopgrids.com`;
    }

    case "strandssports":
      return `Strands: Sports Edition #${input.puzzleNumber}\n\n${decoded.grid.join("\n")}\n\nPlay the puzzle: https://www.nytimes.com/athletic/strands-sports-edition/`;

    case "timemachine": {
      const head = input.won ? `${input.score}/6 ✨` : "X/6";
      return `Time Machine (${input.puzzleDate})\n${head}\n\n${decoded.grid.join("\n")}\n\nhttps://boxscore.email/games/time-machine`;
    }

    case "dailyfactorfiction": {
      const result = input.won ? "✅ right" : "❌ wrong";
      return `🟩 Fact or Fiction? 🟪\n\nI got it ${result} on dailyfactorfiction.com/question/daily-${input.puzzleDate}`;
    }

    case "factle": {
      const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const [y, m, d] = input.puzzleDate.split("-").map(Number);
      const label = `${MONTHS[(m ?? 1) - 1] ?? "Jan"} ${d ?? 1}, ${y ?? 2026}`;
      return `Factle @FOS ${label}\n${decoded.grid.join("\n")}\nhttps://frontofficesports.com/trivia/factle/`;
    }

    case "popcultured": {
      const gimme = decoded.metadata?.gimmeDirection === true ? " #gimmedirection" : "";
      return `#PopCultured #${input.puzzleNumber}${gimme}\n${decoded.grid.join("\n")}\nhttps://histordle.com/popcultured/`;
    }

    case "quizl": {
      const bonus = input.score === 5 ? " 🧠" : "";
      return `Play: https://quizl.io\n\nQuizl#${input.puzzleNumber} ${decoded.grid[0] ?? ""}${bonus}`;
    }

    case "thruline":
      return `Thruline ${input.puzzleDate}\n${decoded.grid.join("\n")}\nhttps://cyllibi.com/thruline`;

    case "top5trivia":
      return `Top 5 Daily (#${input.puzzleNumber})\n${decoded.grid[0] ?? ""}\nhttps://topfivetrivia.com/?utm_medium=share`;

    case "craftconnections": {
      const secs = Number(decoded.metadata?.seconds);
      const timeLine =
        Number.isFinite(secs) && secs >= 0
          ? `\n⏱️ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`
          : "";
      return `CraftConnections ⛏️\nPuzzle #${input.puzzleNumber}\n${decoded.grid.join("\n")}${timeLine}\nhttps://craftconnections.net/`;
    }

    case "guessthegame":
      return `#GuessTheGame #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\nhttps://GuessThe.Game`;

    case "jingle": {
      const secs = Math.max(0, Math.round(Number(decoded.metadata?.seconds ?? 0)));
      const timeStr = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
      const rankStr =
        decoded.metadata?.firstPlace === true
          ? "achieved first place! You can't beat me."
          : `placed in the top ${(Number(decoded.metadata?.pctTenths ?? 0) / 10).toFixed(1)}%, can you beat me?`;
      return `I scored ${input.score} on Jingle challenge #${input.puzzleNumber}! I finished in ${timeStr} and ${rankStr} https://jingle.rs\n\n${decoded.grid.join("\n")}`;
    }

    case "marathondle":
      return `Marathondle ${input.puzzleDate}\n${decoded.summaryLabel}\n${decoded.grid.join("\n")}\nhttps://marathondle.com/`;

    case "patchdle": {
      const path = decoded.metadata?.archive === true ? `/archive/${input.puzzleNumber}` : "";
      return `Patchdle #${input.puzzleNumber} ${decoded.summaryLabel}\n${decoded.grid[0] ?? ""}\npatchdle.com${path}`;
    }

    case "pikadoku": {
      const lives = Number(decoded.metadata?.livesLeft ?? 0);
      return `Pikadoku ${input.puzzleDate}\n${decoded.grid.join("\n")}\nLIVES LEFT: ${lives}/6\n\npikadoku.dentotino.com`;
    }

    case "pokegrid": {
      const correct = Number(decoded.metadata?.correct ?? input.score);
      const rarity = Number(decoded.metadata?.rarity ?? 0);
      const arch = decoded.metadata?.archive === true ? "🗄️ (from the archives)\n" : "";
      const perfect = correct === 9 ? "PERFECT!\n" : "";
      return `PokeGrid #${input.puzzleNumber} - ${correct}/9\n${arch}\n${perfect}${decoded.grid.join("\n")}\nRarity: ${rarity}\n\nPlay at @PokegridGame pokegrid.net`;
    }

    case "pufferdle": {
      const badges = [
        decoded.metadata?.caught === true ? "🎣" : "",
        decoded.metadata?.treasure === true ? "👑" : "",
        decoded.metadata?.perfect === true ? "⭐" : "",
      ].join("");
      const badgeLine = badges ? `${badges}\n` : "";
      return `Pufferdle #${input.puzzleNumber} ${decoded.summaryLabel}\n${badgeLine}${decoded.grid.join("\n")}\nhttps://pufferdle.com/`;
    }

    case "royaledle":
      return `My #Royaledle results for today:\n\n${decoded.grid.join("\n")}\n\nhttps://royaledle.com`;

    case "silksongdle": {
      const modeCode = String(decoded.metadata?.modeCode ?? "c");
      const tries = Number(decoded.metadata?.tries ?? input.score);
      const modeNames: Record<string, { subject: string; mode: string }> = {
        c: { subject: "character", mode: " in classic mode" },
        j: { subject: "enemy", mode: " in hunter's journal mode" },
        s: { subject: "character", mode: " in silhouette mode" },
        t: { subject: "tool", mode: " in tools mode" },
        l: { subject: "location", mode: "" },
        v: { subject: "character", mode: " in voice lines mode" },
      };
      const meta = modeNames[modeCode] ?? modeNames.c!;
      const gridPart = decoded.grid.length > 0 ? `\n\n${decoded.grid.join("\n")}` : "";
      if (input.won) {
        const unit = tries === 1 ? "try" : "tries";
        return `I found today's Silksongdle ${meta.subject}${meta.mode} in ${tries} ${unit}.${gridPart}\n\nPlay at ${modeCode === "c" ? "Silksongdle.com" : "silksongdle.com"}`;
      }
      const unit = modeCode === "l" ? (tries === 1 ? "attempt" : "attempts") : tries === 1 ? "guess" : "guesses";
      return `I gave up on today's Silksongdle ${meta.subject}${meta.mode} after ${tries} ${unit}.${gridPart}\n\nPlay at ${modeCode === "c" ? "Silksongdle.com" : "silksongdle.com"}`;
    }

    case "spiredle": {
      const guesses = Number(decoded.metadata?.guesses ?? input.score);
      const status = input.won
        ? `I solved today's Spiredle in ${guesses} ${guesses === 1 ? "guess" : "guesses"}!`
        : "I didn't guess today's card. Can you do better?";
      return `Spiredle ${input.puzzleDate}\n\n${status}\n\n${decoded.grid.join("\n")}\nspiredle.com`;
    }

    case "squirdle":
      return `Squirdle Daily ${input.puzzleNumber} - ${decoded.summaryLabel}\n${decoded.grid.join("\n")}`;

    case "steamdle": {
      const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const [y, m, d] = input.puzzleDate.split("-").map(Number);
      const dateLabel = `${MONTHS[(m ?? 1) - 1] ?? "Jan"} ${d ?? 1}, ${y ?? 2026}`;
      const invite = input.won
        ? `I guessed the Steam game in ${input.score} ${input.score === 1 ? "clue. Can you match it?" : "clues. Can you beat me?"}`
        : "This Steam game stumped me. Can you solve it?";
      return `Steamdle · ${dateLabel} · ${decoded.summaryLabel}\n${decoded.grid[0] ?? ""}\n\n${invite}\nhttps://steamdle.com/?utm_source=player_share&share_date=${input.puzzleDate}`;
    }

    case "streetfighterdle": {
      const [y, m, d] = input.puzzleDate.split("-");
      const dateStr = y && m && d ? `${Number(m)}/${Number(d)}/${y}` : input.puzzleDate;
      const tier = input.score <= 2 ? "(easy)" : input.score <= 4 ? "(medium)" : "(hard)";
      return `I found #StreetFighterdle ${dateStr} in ${input.score}/6 ${tier} ⚔️\n${decoded.grid.join("\n")}\n\nhttps://streetfighterdle.com`;
    }

    case "weakdle":
      return `Weakdle ${input.puzzleDate}\n${decoded.grid.join("\n")}\n\ndentotino.com/weakdle`;

    case "zoomout": {
      const emojis = ["😭", "🤓", "😎", "😊", "😀", "🥵"];
      const endEmoji = input.won
        ? (emojis[input.score] ?? "😀")
        : decoded.metadata?.overlapLoss === true
          ? "😩"
          : "😭";
      return `🔎 ZoomOut ${input.puzzleDate}: ${decoded.grid[0] ?? ""} ${endEmoji}\nhttps://zoomout.videoludid.com/daily/${input.puzzleDate}`;
    }

    case "aitaguesser":
      return `AITA Guesser ${input.puzzleNumber} ${decoded.summaryLabel}\n${decoded.grid[0] ?? ""}\n\nPlay AITA Guesser: https://muhashi.com/aita-guesser`;

    case "archiguessr":
      return `ArchiGuesser #${input.puzzleNumber}\n🏛 ${decoded.grid[0] ?? ""}\n\nhttps://archiguesser.com/replay/${input.puzzleNumber}`;

    case "coastle":
      return `Coastle ${input.puzzleNumber} ${decoded.summaryLabel}\n${decoded.grid.join("\n")}`;

    case "facedle":
      return `Facedle #${input.puzzleNumber}\n${input.won ? "🤩" : "😖"}${decoded.grid[0] ?? ""}\nhttps://facedle.app`;

    case "guessthebook":
      return `#GuessTheBook #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\nhttps://GuessTheBook.app`;

    case "guessthelogo":
      return `#GuessTheLogo #${input.puzzleNumber}\n\n${decoded.grid[0] ?? ""}\n\nhttps://GuessTheLogo.wtf`;

    case "mirrormirror":
      return `🪞 MIRROR MIRROR 🪞 #${input.puzzleNumber}\nScore: ${decoded.summaryLabel}\nhttps://mirrormirrorgame.com`;

    case "morsle":
      return `Morsle ${input.puzzleDate}: ${decoded.summaryLabel}\n${decoded.grid.join("\n")}\nCan you beat todays Morsle? https://decipher.wiki/morsle`;

    case "poemdle":
      return `Poemdle #${input.puzzleNumber} ${decoded.summaryLabel}\n${decoded.grid[0] ?? ""}\nhttps://poemdle.org/`;

    case "goalless":
      return `#GoalLess ${input.puzzleNumber}\n\n${decoded.grid.join("\n")}\n\n#PlayFootballGames\nhttps://playfootball.games/goalless/`;

    case "minegames":
      return `#MineGames #${input.puzzleNumber} ${input.won ? "😎" : "😵"}\n\n${decoded.grid.join("\n")}\n\n#PlayFootballGames\nhttps://playfootball.games/mine-games/`;

    case "footytenaball": {
      const pts = typeof decoded.metadata?.points === "number" ? `${decoded.metadata.points}pts ` : "";
      const found = typeof decoded.metadata?.found === "number" ? decoded.metadata.found : input.score;
      return `#FootyTenaBall ${input.puzzleNumber} ${pts}${found}/10\n\n${decoded.grid.join("\n")}\n#PlayFootballGames\nhttps://playfootball.games/football-tenable`;
    }

    case "footballbingo": {
      const found = typeof decoded.metadata?.found === "number" ? decoded.metadata.found : input.score;
      const lines = [`#FootballBingo ${input.puzzleNumber} ${found}/16`];
      if (typeof decoded.metadata?.playersUsed === "number") {
        lines.push(`BINGO in ${decoded.metadata.playersUsed}`);
      }
      if (typeof decoded.metadata?.efficiency === "number") {
        lines.push(`Efficiency: ${decoded.metadata.efficiency}%`);
      }
      lines.push("", ...decoded.grid, "", "#PlayFootballGames", "https://playfootball.games/football-bingo/daily/");
      return lines.join("\n");
    }

    case "missingxi": {
      const found = typeof decoded.metadata?.found === "number" ? decoded.metadata.found : input.score;
      const guesses = typeof decoded.metadata?.guesses === "number" ? decoded.metadata.guesses : found;
      const rows = decoded.grid.length > 0 ? decoded.grid.join("\n") : "1️⃣".repeat(Math.max(1, found));
      return `#MissingXI ${input.puzzleNumber} ${found}/11 ${guesses}\n\n${rows}\n#PlayFootballGames\nhttps://playfootball.games/missing-11/global/`;
    }

    case "gegenpressure":
      return `#Gegenpressure ${input.puzzleNumber}\n\n${decoded.grid.join("\n")}\n\nhttps://playfootball.games/gegenpressure/`;

    case "fanfavourites":
      return `#FANFAVOURITES ${input.puzzleNumber} ${input.score}\n\n#PlayFootballGames\nhttps://playfootball.games/fan-favourites/`;

    case "futbollista": {
      const found = typeof decoded.metadata?.found === "number" ? decoded.metadata.found : input.score;
      const total = typeof decoded.metadata?.total === "number" ? decoded.metadata.total : input.maxScore;
      return `#FutbolLISTa ${input.puzzleNumber} ${found}/${total}\n\n${decoded.grid.join("\n")}\n\n#PlayFootballGames\nhttps://playfootball.games/futbol-list-a`;
    }

    case "whoareya":
      return `Who Are Ya ${input.puzzleNumber} ${decoded.summaryLabel}\n\n${decoded.grid.join("\n")}\n\n#PlayFootballGames\nhttps://playfootball.games/who-are-ya/big-4/`;

    case "theheatmap":
      return `#TheHeatmap ${input.puzzleNumber}\n\n${decoded.grid.join("\n")}\n\n#PlayFootballGames\nhttps://playfootball.games/the-heatmap/`;

    case "box2box": {
      const lines = [`Box2Box #Box2Box ${input.puzzleNumber}`, "", ...decoded.grid, ""];
      if (typeof decoded.metadata?.seconds === "number") {
        lines.push(`CLEARED IN: ${formatDurationSeconds(decoded.metadata.seconds)}`);
      }
      lines.push(`SCORE: ${input.score}`);
      if (typeof decoded.metadata?.level === "string") {
        lines.push(`LEVEL: ${decoded.metadata.level}`);
      }
      lines.push("", "#PlayFootballGames", "https://playfootball.games/box2box/european-league/");
      return lines.join("\n");
    }

    case "careerpathchallenge":
      return `Career Path Challenge ${input.puzzleNumber} ${decoded.summaryLabel}\n\n${decoded.grid[0] ?? ""}\n\n#PlayFootballGames\nhttps://playfootball.games/career-path-challenge/`;

    case "contextinho": {
      const guesses = typeof decoded.metadata?.guesses === "number" ? decoded.metadata.guesses : input.score;
      const hints = typeof decoded.metadata?.hints === "number" ? decoded.metadata.hints : 0;
      const verb = input.won ? "solved in" : "failed with";
      const gWord = guesses === 1 ? "guess" : "guesses";
      const hPart = hints > 0 ? ` and ${hints} ${hints === 1 ? "hint" : "hints"}` : "";
      return `#Contextinho ${input.puzzleNumber} ${verb} ${guesses} ${gWord}${hPart}\n\n${decoded.grid.join("\n")}\n#PlayFootballGames\nhttps://playfootball.games/contextinho/`;
    }

    case "footballconnections":
      return `#FootballConnections ${input.puzzleNumber}\n\n${decoded.grid.join("\n")}\n\n#PlayFootballGames\nhttps://playfootball.games/football-connections/`;

    case "footballwordle":
      return `Football Wordle ${input.puzzleNumber} ${decoded.summaryLabel}\n\n${decoded.grid.join("\n")}\n\n#PlayFootballGames\nhttps://playfootball.games/football-wordle/`;

    case "whoateallthepies":
      return `#WhoAteAllThePies ${input.puzzleNumber} ${decoded.summaryLabel}\n\n${decoded.grid.join("\n")}\n\n#PlayFootballGames\nhttps://playfootball.games/who-ate-all-the-pies/`;

    case "superdraftsoccer": {
      const mode = typeof decoded.metadata?.mode === "string" ? decoded.metadata.mode : "Remix";
      const modeLabel = mode.charAt(0).toUpperCase() + mode.slice(1);
      return `#SuperDraftSoccer ${modeLabel} ${input.puzzleNumber} ${decoded.summaryLabel}\n\n#PlayFootballGames\nhttps://playfootball.games/superdraft-soccer`;
    }

    case "doggle":
      return `Do you know the breed of this dog?\n\nPlay the dog guessing game at: https://doggle.app \n\nDOGGLE #${input.puzzleNumber}\n${decoded.grid.join("\n")}`;

    case "dogglemixed":
      return `Do you know the breed of this dog?\n\nPlay the dog guessing game at: https://doggle.app \n\nDOGGLE #${input.puzzleNumber}\n${decoded.summaryLabel}\n${decoded.grid.join("\n")}`;

    case "cramdle":
      return `Cramdle #${input.puzzleNumber} 📦\n${decoded.grid.join("\n")}\nhttps://cramdle.com`;

    case "takes":
      return `Takes #${input.puzzleNumber}\n\n${decoded.grid.join("\n")}\n\nPlay at https://takes.clevergoat.com/?ref=shared`;

    case "centroid": {
      const dist = Number(decoded.metadata?.totalDistance ?? 0);
      return `Centroid ${input.puzzleDate}\nScore: ${input.score}/${input.maxScore || 30}\n${decoded.grid[0] ?? ""}\nTotal Distance: ${dist.toFixed(1)}px\nStreak: 1 🔥`;
    }

    default:
      return `${game?.icon ?? "🎯"} ${game?.name ?? input.gameSlug} #${input.puzzleNumber}: ${decoded.summaryLabel}`;
  }
}

export { parseFormattedInt };
