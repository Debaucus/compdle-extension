import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "./nativeShare.js";
import {
  formatUnlockCountdown,
  getGameUnlockRemainingMs,
  getPuzzleNumberForDate,
  isGameAvailableOnDate,
} from "./normalize.js";
import {
  GAMES,
  decodeScoreNotation,
  extractShareTextMatches,
  getGame,
  listPublicGames,
  mergeScoreNotation,
  parseMultipleShareTexts,
  parseShareText,
} from "./registry.js";

const SAMPLE_FIXTURES: Array<{ slug: string; text: string }> = [
  {
    slug: "wordle",
    text: `Wordle 1,245 3/6

⬛🟨⬛⬛⬛
🟩🟩⬛🟨⬛
🟩🟩🟩🟩🟩`,
  },
  {
    slug: "connections",
    text: `Connections
Puzzle #523
🟨🟨🟨🟨
🟩🟩🟩🟩
🟦🟦🟦🟦
🟪🟪🟪🟪`,
  },
  {
    slug: "strands",
    text: `Strands #256
“Mark my words”
🔵🔵🟡🔵
🔵🔵💡🔵`,
  },
  {
    slug: "mini",
    text: "I solved the 11/18/2026 New York Times Mini Crossword in 0:45! https://www.nytimes.com/badges/games/mini.html?d=2026-11-18&t=45",
  },
  {
    slug: "pips",
    text: `Pips #458 Easy 🟢 0:15 🍪
Pips #458 Medium 🟡 0:32 🍪
Pips #458 Hard 🔴 0:54 🍪`,
  },
  {
    slug: "crossword",
    text: "I solved the 11/18/2026 New York Times Crossword in 8:42! https://www.nytimes.com/badges/games/daily.html?d=2026-11-18&t=522",
  },
  {
    slug: "krillion",
    text: `Krillion #126 🦐
310

🦑🫧🦑⬛🦑🦑🦑`,
  },
  {
    slug: "fermi",
    text: `Fermi · No. 115
01 ↓ 3.00×
02 ↓ 2.80×
03 ↓ 32.5×
─────────
6.49× score · top 60%
https://fermi.gg/s/daily`,
  },
  {
    slug: "globle",
    text: `🌎 Nov 18, 2026 🌍
🔥 1 | Avg. Guesses: 14
⬜🟨⬜⬜⬜🟨🟥🟧
🟥🟥🟩 = 11

https://globle-game.com
#globle`,
  },
  {
    slug: "dailyorbs",
    text: `DailyOrbs November 12 2026
https://dailyorbs.com/2026-11-12?utm_source=share
💜🟣💜🟣💜🟢💙🔵💙💙💚💚💚🟠🧡🧡🟠🏆`,
  },
  {
    slug: "waffle",
    text: `#waffle1702 4/5

🟩🟩🟩🟩🟩
🟩⭐⬜⭐🟩
🟩🟩🟩🟩🟩
🟩⭐⬜⭐🟩
🟩🟩🟩🟩🟩`,
  },
  {
    slug: "quordle",
    text: `Daily Quordle 1759
4️⃣6️⃣
7️⃣8️⃣`,
  },
  {
    slug: "contexto",
    text: `I played contexto.me #1523 and got it in 24 guesses.

🟩🟩 4
🟨🟨🟨 7
🟥🟥🟥🟥🟥🟥 13`,
  },
  {
    slug: "octordle",
    text: `Daily Octordle #1759
4️⃣6️⃣
7️⃣8️⃣
9️⃣🔟
🕚🕛
Score: 67`,
  },
  {
    slug: "worldle",
    text: `#Worldle #1762 (18.11.2026) 3/6 (100%)
🟩🟩🟨⬜⬜⬅️
🟩🟩🟩🟩⬜↖️
🟩🟩🟩🟩🟩🎉`,
  },
  {
    slug: "travle",
    text: `#travle #1435 +0 (Perfect)
✅🟩🟩✅`,
  },
  {
    slug: "timeguessr",
    text: `TimeGuessr #1267 — 42,350/50,000
1️⃣ 🏆9,100 · 📅 1y · 🌍 1.5mi
2️⃣ 🏆8,400 · 📅 3y · 🌍 4.2mi
3️⃣ 🏆7,500 · 📅 8y · 🌍 25.0mi
4️⃣ 🏆8,850 · 📅 2y · 🌍 1200ft
5️⃣ 🏆8,500 · 📅 0y · 🌍 3.1mi
https://timeguessr.com`,
  },
  {
    slug: "framed",
    text: `Framed #1714
🎥 🟥 🟥 🟩 ⬛ ⬛ ⬛`,
  },
  {
    slug: "bandle",
    text: `Bandle #1553 3/6
🟥🟥🟩⬜⬜⬜
Found: 145/150 (96.7%)
https://bandle.app`,
  },
  {
    slug: "costcodle",
    text: `Costcodle Classic #1156 3/6
⬆️🟥
⬇️🟨
✅

Play now at https://www.costcodle.com`,
  },
  {
    slug: "nerdle",
    text: `nerdlegame 1764 3/6

⬛🟪⬛🟩⬛🟪🟪⬛
🟪🟩🟪🟩⬛🟩🟪🟩
🟩🟩🟩🟩🟩🟩🟩🟩`,
  },
  {
    slug: "queens",
    text: `Queens #932 | 0:34 👑
https://lnkd.in/queens`,
  },
  {
    slug: "pinpoint",
    text: `Pinpoint #932 | 2/5 📌
🟦🟦⬜⬜⬜
https://lnkd.in/pinpoint`,
  },
  {
    slug: "tango",
    text: `Tango #772 | 0:48 ☀️🌙
https://lnkd.in/tango`,
  },
  {
    slug: "crossclimb",
    text: `Crossclimb #932 | 1:12 🪜
https://lnkd.in/crossclimb`,
  },
  {
    slug: "catfishing",
    text: `catfishing.net
#878 - 7.5/10
🐈🐟🐈🥚🐈
🐈🐈🐟🐈🐈`,
  },
  {
    slug: "tradle",
    text: `#Tradle #1718 4/6
🟩🟩🟨⬜⬜⬅️
🟩🟩🟩⬜⬜↗️
🟩🟩🟩🟩⬜⬇️
🟩🟩🟩🟩🟩🎉`,
  },
  {
    slug: "squaredle",
    text: `Squaredle #1748 35/35 (+6 bonus)
In 4:12 (94% accuracy)
https://squaredle.app`,
  },
  {
    slug: "cluesbysam",
    text: `I solved the daily #CluesBySam, Nov 18th 2026 (Medium), in less than 8 minutes
🟩🟩🟩🟩
🟩🟩🟩🟩
🟩🟩🟩🟩
🟠🟩🟨🟩
🟠🟩🟩🟩
https://cluesbysam.com/`,
  },
  {
    slug: "dailydozen",
    text: `The Dozen: Daily Trivia
Game 1214

Score: 785
🟩🟩🟪
🟩🟥🟩
🟩🟩🟩
8 Correct, Time 1:23

dailydozentrivia.com`,
  },
  {
    slug: "moviegrid",
    text: `Movie Grid - 11/18/2026:

7/9 Correct

Score: 642

🟩🟩🟩
🟩⬜🟩
🟩⬜🟩
https://www.moviegrid.io`,
  },
  {
    slug: "movietomovie",
    text: `Movie to Movie Challenge
Deadpool (2016) ➡ Pulp Fiction (1994)
🎬🧑🎬🧑🎬
https://movietomovie.com/play/293660/680`,
  },
  {
    slug: "boxofficegame",
    text: `boxofficega.me
May 17, 1991
✅ 200
✅ 180
❌ 0
✅ 150
✅ 200
➕ 100
🏆 830`,
  },
  {
    slug: "cine2nerdle",
    text: `CineNerdle #1477
Reviews: -2
Metrics: -1
Incorrect: -1
Final Score: 16/20

www.cinenerdle.app`,
  },
  {
    slug: "spellcheck",
    text: `Spellcheck #1358
🟩🟩🟩🟩🟩
🟩🟩🟨🟩🟥
🟩🟥🟩🟥🟥
https://spellcheck.xyz`,
  },
  {
    slug: "puckdoku",
    text: `Puckdoku Game 1235 - 8/9:

42 Uniqueness
🟩🟩🟩
🟩⬜🟩
🟩🟩🟩

https://www.puckdoku.com`,
  },
  {
    slug: "foodguessr",
    text: `I got 12,450 on the FoodGuessr Daily!

That's 1,230 points above today's average! 🎉

🌕🌕🌕🌕🌗 4,500 (Round 1)
🌕🌕🌕🌗🌑 2,950 (Round 2)
🌕🌕🌕🌕🌕 5,000 (Round 3) 💯

Nov 18, 2026
Play here: https://www.foodguessr.com/`,
  },
  {
    slug: "scrandle",
    text: "🟩🟥🟩🟩🟩🟩🟩🟩🟩🟩 9/10 | 2026-11-18 | https://scrandle.com",
  },
  {
    slug: "moreless",
    text: `More/Less #447 — 18/25

🟩🟩🟥🟩🟩 Google Searches
🟩🟩🟩🟩🟥 Spotify Streams
🟩🟥🟩🟩🟩 Movie Ratings
🟩🟩🟩🟥🟥 Prices
🟩🟩🟩🟩🟩 Trivia

Play at lessgames.com/moreless`,
  },
  {
    slug: "thrice",
    text: `Thrice Nov 18, 2026
Score: 11/15

Round 1: 3
Round 2: 2
Round 3: 3
Round 4: ❌
Round 5: 3

https://thrice.geekswhodrink.com`,
  },
  {
    slug: "disorderly",
    text: `I just played Disorderly! - Order these movies from oldest to newest
https://playdisorderly.com/game/L96i4v

1️⃣ 🔴 🟢 🔴 🟢
2️⃣ 🟢 🟢 🟢 🟢
3️⃣ 🔴 🔴 🟢 🟢
4️⃣ 🔴 🔴 🟢 🟢
5️⃣ 🔴 🟢 🟢 🟢
6️⃣ 🟢 🟢 🟢 🟢`,
  },
  {
    slug: "juxtastat",
    text: `Juxtastat 1173 4/5

🟩🟩🟥🟩🟩

https://juxtastat.org`,
  },
  {
    slug: "angle",
    text: `#Angle #1611 3/4 · made it in 2
⬆️ 🟧🟧🟧⬜⬜
⬇️ 🟧🟧🟧🟧⬜
🎉 🟩🟩🟩🟩🟩
https://www.angle.wtf`,
  },
  {
    slug: "cutle",
    text: "Cutle #360: 🎉 50:50 🎉 (2026-11-18) - https://pfiffel.com/cutle",
  },
  {
    slug: "kindahardgolf",
    text: `kindahard.golf #595

📝 14

4.⛳ 4
3.⛳ 3
2.⛳ 2
1.⛳ 1
0.🏌️ 4

https://kindahard.golf`,
  },
  {
    slug: "halfsies",
    text: `halfsies no. 58 · 2.4% off · razor
🟩 🍎 49.8 / 50.2
🟨 🍌 47.5 / 52.5
🟩 🍕 50.3 / 49.7
🟧 🍰 45.2 / 54.8
🟩 🍩 49.9 / 50.1
#12 of 4,321 today · 🔥 4`,
  },
  {
    slug: "stackdle",
    text: `Stack five #79 · 2026-11-18 — The Lighthouse
48.2 cm · 5/5 standing
✓ 40.0 cm goal cleared · ★ 45.0 cm stretch cleared
Can you beat my 48.2 cm?
Your turn: https://stackdle.dev/r/abc123`,
  },
  {
    slug: "flipsies",
    text: `flipsies no. 53 · 1050 pts · sticky fingers
🟪 🍳 320 · 2× flip
🟩 🥞 240 · 2× flip
🟨 🍔 150
🟪 🍕 340 · 3× flip
🟥 🍩 missed
🎯 bonus ✅❌✅`,
  },
  {
    slug: "amountle",
    text: `Amountle #322 · 442 pts
🎯🟢🟢🟡🟢
can you beat 442?
https://amountle.dev/s/abc`,
  },
  {
    slug: "powerscadle",
    text: `11/18/2026 Power Scadle Results:
🟩 🟨 ⬛ 🟩 🟩 🟩 🟩 🟩 🟩 🟩 
Score: 8 / 10 (80%)
Play at https://www.powerscadle.com`,
  },
  {
    slug: "sizeitup",
    text: `Size It Up
#101

Score: 425/500

🟥🟥🟥🟥⬜ 84
🟥🟥🟥🟥🟥 96
🟥🟥🟥⬜⬜ 65
🟥🟥🟥🟥⬜ 80
🟥🟥🟥🟥🟥 100

https://magnitudle.com/size-it-up`,
  },
  {
    slug: "fridgle",
    text: `“quiet silver rain
falls softly on the blue glass”

— #fridgle 96
https://fridgle.net/p/abc123`,
  },
  {
    slug: "songless",
    text: `I found the Top Hits song in 2 seconds 😎 [Songless #447]

⬜🟥🟩⬛⬛

Play Today's Game: https://less.gg/songless`,
  },
  {
    slug: "21dle",
    text: `21dle #5
19/21 🤏

5️⃣/4️⃣/4️⃣/6️⃣

play at: https://21dle.com/game/2026-12-18`,
  },
  {
    slug: "daybrix",
    text: `🧱 #DayBrix for Wavy Wednesday, 18 Nov 2026: 🌟100% in 42.3 seconds
https://vole.wtf/daybrix/`,
  },
  {
    slug: "minigolfle",
    text: `MINIGOLFLE #415
2 + 3 + 4 = 9 STROKES
TOP 15% / STREAK 4

https://minigolfle.com`,
  },
  {
    slug: "puttday",
    text: `putt.day #190 ⛳ 3/4 Birdie · 1 restart · 🔥4
🌍 beat 72% of today's golfers
🟢🟡🟢
Can you beat 3?
https://putt.day`,
  },
  {
    slug: "puttsies",
    text: `Puttsies No. 46 · 24 strokes (-3)
🟪🟩🟪🟨🟩🟩🟧🟩🟪 🔥 5
https://puttsies.dev`,
  },
  {
    slug: "squishybilliards",
    text: `🎱 Squishy Billiards #136 ☀️
Cleared in 6 shots

1: 🟠 🟡

https://squishybilliards.com`,
  },
  {
    slug: "tiltanic",
    text: `I passed 14 gates on Tiltanic course #50. That beats 78% of players.
Can you pass 15?
https://tiltanic.com/`,
  },
  {
    slug: "umpscount",
    text: `⚾ Ump's Count · Dec 7, 2026 · 🔥4
🏆 42/50 · Big League
🟩🟩🟥🟩🟩 4/5 calls right

https://umpscount.com`,
  },
  {
    slug: "wantedle",
    text: `WANTEDLE #443 - Medium
S - 4.2s - Top 12%
5 days in a row

👀
https://wantedle.com`,
  },
  {
    slug: "enchantworldle",
    text: `Enchant Worldle #1704 3/10
https://enchantworldle.com

⬛🟨⬛⬛🟩⬛
🟩🟩🟨🟩⬛🟨
🟩🟩🟩🟩🟩🟩`,
  },
  {
    slug: "mahjonghandle",
    text: `Mahjong Handle 1750 3/6
https://mahjong-handle.update.sh/

⬜🟨⬜⬜🟩⬜🟨⬜⬜🟩⬜⬜🟨🟩
🟩🟩🟨⬜🟩🟩⬜🟨🟩🟩⬜⬜🟩🟩
🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩`,
  },
  {
    slug: "pokle",
    text: `#Pokle #1602
⬜🟨⬜
🟨🟩⬜
🟩🟩🟩
poklegame.com`,
  },
  {
    slug: "chessle",
    text: `Chessle 1735 (Normal) 3/6

⬛🟨🟩⬛⬛🟨
🟩🟩🟩⬛🟨⬛
🟩🟩🟩🟩🟩🟩
https://jackli.gg/chessle`,
  },
  {
    slug: "chessguessr",
    text: `Chessguessr #1587 3/5

⬛🟨⬛🟩⬛
🟩⬛🟨🟩🟩
🟩🟩🟩🟩🟩

https://chessguessr.com`,
  },
  {
    slug: "matle",
    text: `I solved MATLE #628 in 3/5 attempts! ♟️
🟩🟨⬛🟩⬛
https://www.matle.io`,
  },
  {
    slug: "chesscomdaily",
    text: `I solved the Chess.com Daily Puzzle! 2026-11-18
Score: 💚💚💚💚💚 (5/5)
https://www.chess.com/puzzle/daily`,
  },
  {
    slug: "echochess",
    text: `ECHO CHESS
Daily Classic 2026-11-18

♟️♞♜
⬜️🟨✅
✅✅✅
⭐⭐☆

12 sec
2 tries
7 moves

https://echochess.com`,
  },
  {
    slug: "ronin",
    text: `I completed #Ronin #693 https://www.andrewt.net/puzzles/ronin`,
  },
  {
    slug: "colorfle",
    text: `Colorfle 1668 3/6 
⬜🟨⬜
🟨🟩⬜
🟩🟩🟩
My average color accuracy was 92.4%!`,
  },
  {
    slug: "chroma",
    text: `#Chroma
Challenge 760

✅ Cobalt Blue 
❌ Chartreuse 
✅ Terracotta 
✅ Emerald 
✅ Saffron `,
  },
  {
    slug: "crayondle",
    text: `🖍️ Crayondle 2026-11-18
Macaroni and Cheese
█████████░ 91%
https://www.crayondle.com`,
  },
  {
    slug: "hexcodle",
    text: `I got Hexcodle #1197 in 4! Score: 89%

⬇️⬇️⬆️✓⬆️⬆️

https://hexcodle.com`,
  },
  {
    slug: "colordle",
    text: `Colordle 1723: 
 I got the color in 4! 
 https://colordle.ryantanen.com`,
  },
  {
    slug: "spellify",
    text: `Spellify 992
🔵
🟥🟩🟥🟩✅
https://edhrec.com/games/spellify`,
  },
  {
    slug: "sudoker",
    text: `My Sudoker run - 92.45% 
♠️♥️♦️♣️♠️
Try it at https://sudoker.io?seed=daily-2026-11-18`,
  },
  {
    slug: "dialedcolor",
    text: `Color Daily — Nov 18
Day 7
42.30/50 🟩🟨🟩🟧🟩
https://dialed.gg/color?d=1&s=42.30`,
  },
  {
    slug: "dialedcolor2",
    text: `Color2 Daily — Nov 18
Day 4
41.80/50 🟩🟨🟩🟧🟥
https://dialed.gg/color2?d=1&s=41.80`,
  },
  {
    slug: "takes",
    text: `Takes #305

🟢 Easy: 0:42 (No hints)
🟠 Medium: 1:18 (1 hint)
🔴 Hard: 2:35 (2 hints)

Play at https://takes.clevergoat.com/?ref=shared`,
  },
  {
    slug: "hexcodlemini",
    text: `I got Hexcodle Mini #967 in 3! Score: 92%

⬇️⬆️✓

https://hexcodle.com/mini`,
  },
  {
    slug: "centroid",
    text: `Centroid 2026-11-18
Score: 24/30
EASY: 8/10 (15.2px) | MEDIUM: 9/10 (10.1px) | HARD: 7/10 (25.0px)
Total Distance: 50.3px
Streak: 3 🔥`,
  },
  {
    slug: "dialedsound",
    text: `Sound Daily — Nov 18
Day 5
44.10/50 🟩🟩🟨🟩🟧
https://dialed.gg/sound?d=1&s=44.10`,
  },
  {
    slug: "dialedtime",
    text: `Time Daily — Nov 18
Day 3
39.75/50 🟨🟩🟧🟨🟩
https://dialed.gg/time?d=1&s=39.75`,
  },
  {
    slug: "estimania",
    text: `Estimania 2026-11-18 — Daily Theme

Q1: ████████░░ 80
Q2: ███████░░░ 70
Q3: █████████░ 90
Q4: █████░░░░░ 50
Q5: ██████████ 100

Total: 390/500 🎯 — Better than 78% of players

Think you can beat 390? https://estimania.app`,
  },
  {
    slug: "factual",
    text: `www.playfactual.com November 18
100🎯 95🔥 85🎉 72🙂 61😐 48😬
Final score: 461`,
  },
  {
    slug: "farout",
    text: `🎯 FAR OUT — Nov 18
Q1: 🟢🟢🟢🟢🟢 Perfect
Q2: 🟢🟢🟢🟢⚪ 2 under
Q3: 🟡🟡⚪⚪⚪ 15 over
Score: 84/100 🔥

Play at
https://www.faroutquiz.com`,
  },
  {
    slug: "guesstheangle",
    text: `#GuessTheAngle #648

📐 🟥🟨🟩⬜

https://GuessTheAngle.wtf`,
  },
  {
    slug: "guessthehouse",
    text: `#GuessTheHouse #785

🏠 🟥🟥🟨🟩⬜⬜

https://GuessThe.House`,
  },
  {
    slug: "moneyline",
    text: `💸 Moneyline #293
760/1000

🟩🟩🟥🟩🟩🟩🟥🟩

https://www.fromthethink.com/moneyline`,
  },
  {
    slug: "packle",
    text: "Packle 11/18 ⬇️⬆️🎉",
  },
  {
    slug: "pernight",
    text: `PER NIGHT #96 — 4/6 · 2.5% off
⬜🟧🟨🟩⬛⬛
pernight.app`,
  },
  {
    slug: "timingle",
    text: `Timingle #412
+0.15 seconds

https://www.timingle.com`,
  },
  {
    slug: "chartle",
    text: `📈 Chartle for November 18, 2026: GDP per capita

Guessed in 3 tries
🟥🟥✅⬜️⬜️

Play at https://chartle.cc`,
  },
  {
    slug: "energle",
    text: "Energle ⚡ #170 4/6 🟥🟧🟨🟩 https://energle.org",
  },
  {
    slug: "electle",
    text: `🏛️ Electle #270

🌍❌ ↑
🌍🟡 ↓
🌍✅ ✅

Play at: https://electle.fun
#electle`,
  },
  {
    slug: "flagle",
    text: `#Flagle #1731 (18.11.2026) 4/6
🟥🟥🟩
🟩🟩🟩
https://www.flagle.io`,
  },
  {
    slug: "globeiku",
    text: "Globeiku #1052 3/7 🟥🟥🟩⬜⬜⬜⬜ https://www.globeiku.com",
  },
  {
    slug: "headline",
    text: `🗺️ Headline #293
4,250/5,000

🌎 850 • 42 mi off
🌍 920 • 18 mi off
🌏 780 • 120 mi off
🌎 900 • 25 mi off
🌐 800 • 95 mi off

https://www.fromthethink.com/headline`,
  },
  {
    slug: "globehoppr",
    text: `GlobeHoppr Daily #213
🟣🟣🔴🟢
Jumps: 3 | Missed Guesses: 1 | Hints: 0
Overall Score: 4 | Shortest Route: 3
Can you beat my route?

https://globehoppr.com/?d=2026-11-18`,
  },
  {
    slug: "guessthechain",
    text: `Guess the Chain #45 4/6
💡 No clues used
🟥🟧🟨✅
https://guessthechain.com`,
  },
  {
    slug: "geoconnections",
    text: `GeoConnections #662
🟨🟨🟨🟨
🟩🟩🟦🟩
🟩🟩🟩🟩
🟦🟦🟦🟦
🟪🟪🟪🟪
https://geoconnections.net/s/662`,
  },
  {
    slug: "landmarkd",
    text: `🏛️ Landmarkd #295
3/5 • ⏱️ 0:42
🟥🟥🟩⬜⬜

Play at: https://landmarkdgame.com`,
  },
  {
    slug: "seadle",
    text: "Seadle #331 - 4 guesses\n\n⬜🟨🟧🟩\n\nhttps://seadle.muhashi.com/",
  },
  {
    slug: "locatle",
    text: "Locatle #1628 with 3 guesses.\n420 km\n120 km\n0 km 🎉\nhttps://locatle.strct.net",
  },
  {
    slug: "maptap",
    text: "www.maptap.gg November 18\n95🎯 82🏆 74🙂 88👑 91🔥\nFinal score: 430",
  },
  {
    slug: "neighborle",
    text: "🌍 #Neighborle · 18 Nov · France 🇫🇷\nSolved 🏆\n🟩🟩🟥🟩🟩🟩🟩\nhttps://neighborle.com/",
  },
  {
    slug: "platedle",
    text: "Platedle #43 🚘 4/6\n🟦🟨🟧✅\nhttps://platedle.day/",
  },
  {
    slug: "satle",
    text: "🛰Satle #474 4/6\n🟥🟥🟥🟩⬜⬜\nhttps://satle.ca/s",
  },
  {
    slug: "wheretaken",
    text: "📷 #WhereTaken🌎 #1360 (18.11.2026) 4/6\n🟦⬜↗️\n🟦🟨↙️\n🟦🟦➡️\n🟦🟦🎉\n⭐⭐\n\nhttps://wheretaken.teuteuf.fr",
  },
  {
    slug: "wheretakenusa",
    text: "📷 #WhereTaken🇺🇸 #1344 (18.11.2026) 3/6\n🟦⬜↗️\n🟦🟥↙️\n🟦🟦🎉\n⭐⭐\n\nhttps://wheretakenusa.teuteuf.fr",
  },
  {
    slug: "viewdle",
    text: "Viewdle 11/18/2026\n🔥 Streak: 4\n3/6 (Clues: 1)\n🟥🟨🟩\nhttps://viewdle.org",
  },
  {
    slug: "vexle",
    text: "Vexle #12 · France 3/6\n⬛🟨🟩⬛\n🟩🟩🟨⬛\n🟩🟩🟩🟩\n\nvexle.org",
  },
  {
    slug: "ripple",
    text: "Ripple #324 🌊\nEvent 1: ✅\nEvent 2: 🟡 (hint)\nEvent 3: ✅\nScore: 250 points 💡\n\nPlay at: https://ripplegame.app",
  },
  {
    slug: "chrono",
    text: "🥈 CHRONO  #1420\n\n🟢🟢⚪️⚪️🟢🟢\n🟢🟢🟢🟢🟢🟢\n\n⏱: 42.3\n🔥: 5\nhttps://chrono.quest",
  },
  {
    slug: "dailyheadlines",
    text: "📰 www.daily-headlines.com 📰\nNovember 18\n100🎯 95🏆 85🥈 72👍 60🤷\nFinal score: 412",
  },
  {
    slug: "dailyakari",
    text: "Daily Akari 😊 681\nNov 18, 2026 (Wed)\n✅ Solved  🕓 1:42\nhttps://dailyakari.com/",
  },
  {
    slug: "timelinegame",
    text: "⌛ TimeLine Game - 11/18/2026\n\n🟩🟩🟥🟩🟩 🎯⚡\n🔥 Current Streak: 4\n\nCan you beat my score? Play now at playtimeline.com!",
  },
  {
    slug: "clueraider",
    text: "Clue Raider #323 solved\nRelic recovered : Golden Scarab\n\n🟢🟢🟢 · ⏱ 1:23 · 🔥 4\n\nhttps://clueraider.com",
  },
  {
    slug: "dothopper",
    text: "I got Genius. Can you?\nDot Hopper — Nov 18, 2026\n🔵\nPro mode — no Undo\nTries: 2\nhttps://dothopper.com/?ref=share#/play/142",
  },
  {
    slug: "numble",
    text: "#numble150 4/5\n🟩🟩🟩🟩🟩🟩🟩\n🟩⬜🟩⬜🟩⬜🟩\n🟩🟩🟩⭐🟩🟩🟩\n🟩⬜🟩⬜🟩⬜🟩\n🟩🟩🟩🟩🟩🟩🟩\nwafflegame.net/numberwaffle",
  },
  {
    slug: "kuromasu",
    text: "Kuromasu Small #240\nFinal score: ★★★\nTime: 1 minute, 42 seconds!\nhttps://nibble.games/kuromasu/kuromasu-small.html",
  },
  {
    slug: "mazele",
    text: "Mazele 1331 2/6\n\n⬇️⬛️🟨🟩⬛️\n➡️🟨⬛️🟩⬛️\n⬇️🟩🟩🟩🟩\n➡️🟩🟩🟩🟩\n\nhttps://mazele.io/",
  },
  {
    slug: "oneuppuzzle",
    text: "I solved One Up #973 in 1:42. Can you beat me?\nhttps://oneuppuzzle.com/",
  },
  {
    slug: "parlorbox",
    text: "Parlor Box #150\n🟩🟩🟨🟩🟥\nhttps://parlorbox.com",
  },
  {
    slug: "queensweep",
    text: "Perfect! QueenSweep #291\n\n⏱️ 1:24\n❌ 0 mistakes\n\nhttps://playqueensweep.com/s/291-84-0-2026-11-18",
  },
  {
    slug: "regexle",
    text: "regexle.com #142 \nTime: 1:42\nHints: 1\n\n   🟩🟩🟩\n🟩🟨🟩🟩\n   🟩🟩🟩",
  },
  {
    slug: "equations",
    text: "Equations puzzle #412\nNice job!\n🟩 🟩 🟩\n🟥 🟥 🟥\n🟩 🟩 🟩",
  },
  {
    slug: "mathler",
    text: "Mathler #1750 — 3/6\n\n⬜🟨⬜🟨⬜⬜\n🟨🟩🟩⬜🟨🟩\n🟩🟩🟩🟩🟩🟩\n\nCan you beat me? mathler.com",
  },
  {
    slug: "ophex",
    text: "I completed #Ophex #607 with no undos\n\nhttps://www.andrewt.net/puzzles/ophex",
  },
  {
    slug: "numblewtf",
    text: "Numble #1774\nSOLVED: ✅\nNumbers used: 5/6\nFinal answer: 432\n1m 12.345s\nhttps://numble.wtf",
  },
  {
    slug: "tally",
    text: "🔟 #Tally #519\n🔴🟢⚪⚪⚪ ⏱️ 1:23\nTry it yourself at: https://www.tally-game.com",
  },
  {
    slug: "mentle",
    text: "Mentle No. 95\n0:42 · A (95%)\n\n🟪⬜⬜🟪⬜\n⬜🟪⬜⬜🟪\n⬜⬜🟥🟪⬜\n🟪⬜⬜⬜🟪\n\nhttps://mentle.gg",
  },
  {
    slug: "guessthemovie",
    text: "#GuessTheMovie #812\n\n🎥 🟥🟨🟩⬜⬜⬜\n\nhttps://GuessTheMovie.Name",
  },
  {
    slug: "flickle",
    text: "#Flickle #1716\n\n🎬🟥⬛🟩⬜⬜⬜\n\nhttps://flickle.app/",
  },
  {
    slug: "gifflefriends",
    text: "#gifflefriends1282 ☕ 3/6\n\n🟥🟨🟩⬛⬛⬛\n\ngiffle.com/friends",
  },
  {
    slug: "gifflesimpsons",
    text: "#gifflesimpsons1033 🍩 3/6\n\n🟥🟨🟩⬛⬛⬛\n\ngiffle.com/simpsons",
  },
  {
    slug: "moviepyramid",
    text: "Movie Pyramid - 12/23/2026:\n\n7/10 Correct\n\nScore: 540\n\n        🟩\n     🟩⬜\n   🟩⬜🟩\n 🟩🟩⬜🟩\n\nhttps://www.moviepyramid.io",
  },
  {
    slug: "moviesnake",
    text: "Movie Snake - 12/23/2026:\n\n7/9 Correct\n\nScore: 610\n\n🟩🟩🟩🟩⬜🟩⬜🟩🟩\n\nhttps://www.moviesnake.io",
  },
  {
    slug: "wonderhop",
    text: "Wonderhop #80 · ☁️ Sky 560/700\n⭐🟩🟨🟩🟧🟥⭐\n🔥 5 · 🏆 12th/1,240\nCan you beat it? https://wonderhop.io/?defi=80C560&c=copie",
  },
  {
    slug: "guesstheaudio",
    text: "#GuessTheAudio #1330\n\n🔊 🟥🟨🟩⬜⬜⬜\n\nhttps://GuessTheAudio.com",
  },
  {
    slug: "heardledaily",
    text: "Heardle • 2026-12-24\n3/6\n🔊 ⬛🟥🟩⬜⬜⬜\n\nhttps://www.heardle.info/daily/\n#Heardle",
  },
  {
    slug: "heardlekpop",
    text: "Heardle K-Pop! #1519 · 🎤 Hook\n\n🔉⬛️🟨🟩⬜️⬜️⬜️\n\n#Heardle #kpop #k-pop\n\nhttps://kpop.heardledecades.com",
  },
  {
    slug: "heardletvthemes",
    text: "Heardle TV Themes #1119\n\n🔉⬛🟨🟩⬜⬜⬜\n\n#Heardle #TVThemes #Music\n\nhttps://tv.heardledecades.xyz",
  },
  {
    slug: "lyricle",
    text: "#Lyricle #1705\n\n🟥🟨🟩⬜⬜⬜\n\nGuess the song by lyrics in this fun, daily challenge!\n\nhttps://lyricle.app",
  },
  {
    slug: "musicle",
    text: "Musicle / Pop #1778 (2/3) [🔥]\n\n🟩 🟥 🟩 \n🟩 🟥 🟩 \n🟩 🟥 🟩 \n🟩 🟥 🟩 \n\nhttps://musicle.app/pop",
  },
  {
    slug: "musicvidle",
    text: "#MusicVidle 1702\n\n⚫🟡🟢⚪⚪⚪\n\n▶️ play at MusicVidle.com",
  },
  {
    slug: "perfectpitchpuzzle",
    text: "Perfect Pitch Puzzle - Song #1237 3/6 - Piano 🎹 🎵 🏅\n🟨⬛🟩⬛🟨⬛\n🟩🟩⬛🟨🟩⬛\n🟩🟩🟩🟩🟩🟩\n⬛⬛⬛⬛⬛⬛\n⬛⬛⬛⬛⬛⬛\n⬛⬛⬛⬛⬛⬛",
  },
  {
    slug: "reheardle",
    text: "ReHeardle original #54\n\n🔉⬛🟨🟩⬜⬜⬜\n\n#ReHeardle @ReHeardle\n\nhttps://reheardle.com",
  },
  {
    slug: "reheardlevg",
    text: "ReHeardle videogames #1347\n\n🔉⬛🟨🟩⬜⬜⬜\n\n#ReHeardle #ReHeardleVideoGames @ReHeardle\n\nhttps://reheardle.com/videogames",
  },
  {
    slug: "riffdle",
    text: "Riffdle #201\nlvl: 🌶️\n\nBoogie Bard 🎶 3 attempts · 1 clue\n\n🟦🟪⬛🟪🟦⬛🟦\n🟦🟦🟦🟪🟦🟦⬛\n🟦🟦🟦🟦🟦🟦🟦\n\nhttps://www.synthia.space/riffdle",
  },
  {
    slug: "songswipe",
    text: "#Songswipe #1131 🙈\n🟩🟥🟩🟩🟩\n🟩🟩🟩⬛⬛\n❤️❤️💔 - 8/10",
  },
  {
    slug: "swiftle",
    text: "Swiftle #1745\n\n🎯 Hard Mode\n🔊⬛🟨🟩⬜⬜⬜\n\nhttps://techyonic.co/swiftle",
  },
  {
    slug: "tuneguessr",
    text: "🎵 TuneGuessr #317 3/5\n🟥 ↗️\n🟨 ➡️\n🟩 🎯\n⬜\n⬜\ntuneguessr.net",
  },
  {
    slug: "vgbandle",
    text: "VGBandle #929 3/6\n🟥🟨🟩⬛⬛⬛\nFound: 12/15 (80%)\nCurrent Streak: 4 (max 7)\n#VGBandle #Bandle #Wordle\n\nhttps://vgbandle.app/",
  },
  {
    slug: "disordle",
    text: "Disordle #236 [EASY]\n🧠 Warm (72%)\n1. ❄️ 25%\n2. 🔥 85%\n🔎 60%\n3. 🎉 100%\ndisordle.com",
  },
  {
    slug: "doctordle",
    text: "Doctordle #526\n🏥 🟥 🟥 🟩 ⬛ ⬛ ⬛\n\nhttps://doctordle.org",
  },
  {
    slug: "dogdle",
    text: "DOGDLE #722\nWon in 3\n⬛🟨⬛⬛🟨\n🟨🟩⬛🟩🟨\n🟩🟩🟩🟩🟩\ndogdle.org/?s=share",
  },
  {
    slug: "poopguessr",
    text: "💩 Poopguessr #207 3/6\n🟥🟨🟥🟥🟨\n🟨🟨🟩🟨🟩\n🟩🟩🟩🟩🟩\nhttps://poopguessr.com/",
  },
  {
    slug: "radiordle",
    text: "🩻 Radiordle Day 361 3/5\n🟥🟨🟩⬛⬛\nhttps://radiordle.org",
  },
  {
    slug: "celtix",
    text: "I completed #Celtix 929 using 12 walls.\n\nhttp://www.andrewt.net/puzzles/celtix?p=929",
  },
  {
    slug: "dailysalami",
    text: "Daily Salami · Dec 24, 2026\nSolved on turn 3/4\n🟥🟥🟩⬜\nhttps://dailysalami.com",
  },
  {
    slug: "dialedshape",
    text: "Shape Daily — Dec 24\n42.50/50 🟩🟩🟨🟩🟨\nhttps://dialed.gg/shape",
  },
  {
    slug: "lawndle",
    text: "Lawndle #143\n🚜 18 steps · ⭐ Perfect route!\nhttps://johalloran.dev/lawndle/",
  },
  {
    slug: "mowkoban",
    text: "Mowkoban 2026-12-24\n+4 (01:23) 🔥 5\nhttps://mowkoban.com/?s=share",
  },
  {
    slug: "carom",
    text: "Carom #327\n12 moves 🏆\n\nhttps://nerdcube.games/carom",
  },
  {
    slug: "numbercrunch",
    text: "Number Crunch #338\n\n14 moves - Perfect clear! ✨\n\nPlay now: https://numbercrunch.fun",
  },
  {
    slug: "luckle",
    text: "Luckle Daily — 2026-12-24 🎲\nTotal Rolls: 42 | L1: 5 | L2: 12 | L3: 25\nTime: 1:14 | Streak: 3\nhttps://luckle.org/",
  },
  {
    slug: "petguessr",
    text: "PetGuessr #164 — 8/10\n🐶🐱❌🐶🐱\n🐶❌🐶🐱🐱\nhttps://petguessr.com",
  },
  {
    slug: "chrononba",
    text: "🥈 CHRONO: BASKETBALL 🏈  #1565\n\n🟢⚪️🟢🟢🟢\n🟢🟢🟢🟢🟢\n\n⏱: 18.4\n🔥: 3\nhttps://nfl.chrono.quest",
  },
  {
    slug: "chrononfl",
    text: "🥇 CHRONO: NFL 🏈  #1565\n\n🟢🟢🟢🟢🟢\n\n⏱: 14.2\n🔥: 6\nhttps://nfl.chrono.quest",
  },
  {
    slug: "factlesports",
    text: "Factle Sports @FOS Dec 24, 2026\nTop 5 NFL passers in 2025\n✅🟨⬜⬜⬜\n✅✅✅✅✅\nhttps://frontofficesports.com/trivia/factle-sports/",
  },
  {
    slug: "icalledgame",
    text: "🔥🏀 I CALLED GAME 🏀 #1096\nScore: 750/1000\nTeams:🏠✅ vs ✈️❌\nYear: ✅\nGame Type: ❌\nCoaches: Skipped.\nPlayers: 🏠3/5 ✈️2/5\nLast Shot: ✅\n\nPercentile Rank: 84.20\n\n@hoopgrids / icalledgame.hoopgrids.com",
  },
  {
    slug: "strandssports",
    text: '\u200bStrands: Sports Edition #65\n"Court vision"\n\n🟢 🟢 🟠 🟢\n💡 🟢 🟢 🟢\n\nPlay the puzzle: https://www.nytimes.com/athletic/strands-sports-edition/',
  },
  {
    slug: "timemachine",
    text: "Time Machine (2026-12-24)\n3/6 ✨\n\n🟥⬆️\n🟥⬇️\n🟩\n\nhttps://boxscore.email/games/time-machine",
  },
  {
    slug: "dailyfactorfiction",
    text: "A penguin can hold its breath for up to 20 minutes.\n\n🟩 Fact or Fiction? 🟪\n\nI got it ✅ right on dailyfactorfiction.com/question/penguin-breath-2026-12-24",
  },
  {
    slug: "factle",
    text: "Factle @FOS Dec 24, 2026\nTop 5 most-visited cities in the world\n✅🟨⬜⬜⬜\n✅✅✅✅✅\nhttps://frontofficesports.com/trivia/factle/",
  },
  {
    slug: "popcultured",
    text: "#PopCultured #1680\n🟧🟨🟩\n🔼🔽🔨\nhttps://histordle.com/popcultured/",
  },
  {
    slug: "quizl",
    text: "Play: https://quizl.io\n\nQuizl#1745 🟩🟥🟩🟩🟩 | 🔥 x4",
  },
  {
    slug: "thruline",
    text: "Thruline 2026-12-24\n🟥🟥\n➖➖⬛\n✅⬛\nhttps://cyllibi.com/thruline",
  },
  {
    slug: "top5trivia",
    text: "Top 5 NFL QBs (#1035)\n🟥🟧🟨🟩🟦\nhttps://topfivetrivia.com/?utm_medium=share",
  },
  {
    slug: "craftconnections",
    text: "CraftConnections ⛏️\nPuzzle #414\n🟨🟨🟨🟨\n🟩🟩🟦🟩\n🟩🟩🟩🟩\n🟦🟦🟦🟦\n🟪🟪🟪🟪\n⏱️ 1:23\nhttps://craftconnections.net/",
  },
  {
    slug: "guessthegame",
    text: "#GuessTheGame #1685\n\n🎮 🟥🟨🟩⬜⬜⬜\n\nhttps://GuessThe.Game",
  },
  {
    slug: "jingle",
    text: "I scored 4500 on Jingle challenge #951! I finished in 0:34 and placed in the top 12.3%, can you beat me? https://jingle.rs\n\n1000 🟢\n850 🟡\n1000 🟢\n650 🟡\n1000 🟢",
  },
  {
    slug: "marathondle",
    text: "Marathondle 2026-12-24\n3/6\n🟥🟩🟥🟩🟥\n🟩🟩🟥🟩🟩\n🟩🟩🟩🟩🟩\nhttps://marathondle.com/",
  },
  {
    slug: "patchdle",
    text: "Patchdle #199 3/6\n🟥🟨🟩\npatchdle.com",
  },
  {
    slug: "pikadoku",
    text: "Pikadoku 2026-12-24\n🟩🟩🟩\n🟩🟩🟩\n🟩🟩🟩\nLIVES LEFT: 4/6\n\npikadoku.dentotino.com",
  },
  {
    slug: "pokegrid",
    text: "PokeGrid #1117 - 9/9\n\nPERFECT!\n\u3000 🔥💧🌿\n⚡🟩🟪🟦\n❄️🟨🔮🟩\n🌿🟩🟩🟩\nRarity: 142\n\nPlay at @PokegridGame pokegrid.net",
  },
  {
    slug: "pufferdle",
    text: "Pufferdle #1228 3/6*\n🎣👑⭐\n⬛🟨🟩⬛⬛\n🟨🟩🟩🟨⬛\n🟩🟩🟩🟩🟩\nhttps://pufferdle.com/",
  },
  {
    slug: "royaledle",
    text: "My #Royaledle results for today:\n\nClassic mode: 3 tries 👌\nPixel mode: 1 try 🎯\nEmoji mode: 2 tries 😎\nDescription mode: 0 tries ❌\n\nhttps://royaledle.com",
  },
  {
    slug: "silksongdle",
    text: "I found today's Silksongdle character in classic mode in 3 tries.\n\n🟥🟧🟩🟥🟥🟥\n🟩🟩🟩🟧🟩🟥\n🟩🟩🟩🟩🟩🟩\n\nPlay at Silksongdle.com",
  },
  {
    slug: "spiredle",
    text: "Spiredle 2026-12-24\n\nI solved today's Spiredle in 3 guesses!\n\n🟥🟥🟩🟧🟥🟧\n🟩🟥🟩🟩🟩🟧\n🟩🟩🟩🟩🟩🟩\nspiredle.com",
  },
  {
    slug: "squirdle",
    text: "Squirdle Daily 1808 - 3/8\n🟦✅🔽🟨✅\n🟦✅🔼✅✅\n✅✅✅✅✅",
  },
  {
    slug: "steamdle",
    text: "Steamdle · Dec 24, 2026 · 3/6\n🟥⬜🟩\n\nI guessed the Steam game in 3 clues. Can you beat me?\nhttps://steamdle.com/?utm_source=player_share&share_date=2026-12-24",
  },
  {
    slug: "streetfighterdle",
    text: "I found #StreetFighterdle 12/24/2026 in 3/6 (medium) ⚔️\n🟥🟥🟩🟥🟩🟥🟩\n🟩🟥🟩🟩🟩🟩🟥\n🟩🟩🟩🟩🟩🟩🟩\n\nhttps://streetfighterdle.com",
  },
  {
    slug: "weakdle",
    text: "Weakdle 2026-12-24\n⚪⬜🟨🟩⬜🟩\n🟣🟨🟨🟩🟩⬜\n🟢🟩🟩🟩🟩🟩\n\ndentotino.com/weakdle",
  },
  {
    slug: "zoomout",
    text: "🔎 ZoomOut 2026-12-24: 🟥🟧🟩⬛⬛ 😎\nhttps://zoomout.videoludid.com/daily/2026-12-24",
  },
  {
    slug: "aitaguesser",
    text: "AITA Guesser 432 2/3\n✅ ❌ ✅\n\nPlay AITA Guesser: https://muhashi.com/aita-guesser",
  },
  {
    slug: "archiguessr",
    text: "ArchiGuesser #1637\n🏛 🟥 🟥 🟩 ⬛ ⬛ ⬛\n\nhttps://archiguesser.com/replay/1637",
  },
  {
    slug: "coastle",
    text: "Coastle 1375 3/6\n🟥🟥⬆️⬇️⬆️⬇️🟩\n🟥🟩⬇️⬆️🟩🟩🟩\n🟩🟩🟩🟩🟩🟩🟩",
  },
  {
    slug: "facedle",
    text: "Facedle #1690\n🤩🟥⬛🟩⬜️⬜️⬜️\nhttps://facedle.app",
  },
  {
    slug: "guessthebook",
    text: "#GuessTheBook #1250\n\n📕 🟥🟨🟩⬜⬜⬜\n\nhttps://GuessTheBook.app",
  },
  {
    slug: "guessthelogo",
    text: "#GuessTheLogo #829\n\n® 🟥🟨🟩⬜⬜\n\nhttps://GuessTheLogo.wtf",
  },
  {
    slug: "mirrormirror",
    text: "🪞 MIRROR MIRROR 🪞 #75\nScore: 94.2%\nhttps://mirrormirrorgame.com",
  },
  {
    slug: "morsle",
    text: "Morsle 2026-12-24: 3/6\n⬛🟨⬛⬛⬛\n🟨🟩⬛🟨⬛\n🟩🟩🟩🟩🟩\nCan you beat todays Morsle? https://decipher.wiki/morsle",
  },
  {
    slug: "poemdle",
    text: "Poemdle #358 3/5\n🟥🟨🟩\nhttps://poemdle.org/",
  },
  {
    slug: "goalless",
    text: "#𝗚𝗢𝗔𝗟𝙇𝙀𝙎𝙎 473\n\n⬜⬜⬜🏆0️⃣1️⃣5️⃣⬜⬜⬜\n🟪🟪🟪🟪🟪🟪🟪🟪🟪🟪 0\n🟩🟩🟩🟩🟩🟩🟩🟩⬜⬜ 15\n\n#PlayFootballGames\nhttps://playfootball.games/goalless/",
  },
  {
    slug: "minegames",
    text: "#MineGames #50 😎\n\n🟩🟩🟩💣\n💣🟩🟩🟩\n🟩💣🟩🟩\n\n#PlayFootballGames\nhttps://playfootball.games/mine-games/",
  },
  {
    slug: "footytenaball",
    text: "#FootyTenaBall 1024 8/10\n\nTop scorers\n\n🟩🟩1️⃣🟩🟩\n🟩🟩2️⃣🟩🟩\n🟩🟩3️⃣🟩🟩\n🟥🟥4️⃣🟥🟥\n🟩🟩5️⃣🟩🟩\n🟩🟩6️⃣🟩🟩\n🟩🟩7️⃣🟩🟩\n🟥🟥8️⃣🟥🟥\n🟩🟩9️⃣🟩🟩\n🟩🟩🔟🟩🟩\n#PlayFootballGames",
  },
  {
    slug: "footballbingo",
    text: "#FootballBingo 1203 16/16\n\nBINGO in 24\nEfficiency: 67%\n\n🟩🟩🟨🟩\n🟩🟩🟩🟩\n🟩🟨🟩🟩\n🟩🟩🟩🟩\n\n#PlayFootballGames",
  },
  {
    slug: "missingxi",
    text: "#MissingXI 519 9/11 18\n\nPremier League 2008/09\n\n🟩1️⃣🟩2️⃣🟩\n🟩❓🟩3️⃣🟩\n\n#PlayFootballGames",
  },
  {
    slug: "gegenpressure",
    text: "#Gegenpressure 75\n\n4️⃣2️⃣ points\n✅ Target beaten\n\n💥 6 lines cleared\n🔥 14 Gung Ho points\nhttps://playfootball.games/gegenpressure/",
  },
  {
    slug: "fanfavourites",
    text: "#FANFAVOURITES 373 86\n\nMost iconic final?\n\n#PlayFootballGames",
  },
  {
    slug: "futbollista",
    text: "#FutbolLISTa 625 7/12\n\nHat-tricks\n\n🟩🟩🟩🟩🟩🟩🟩⬛⬛⬛\n\n#PlayFootballGames",
  },
  {
    slug: "whoareya",
    text: "Big 4 Who Are Ya 128 3/8\n\n⬜🟩🟨⬜⬆️\n⬜🟩🟩🟩⬇️\n🟩🟩🟩🟩🟩\n\n#PlayFootballGames",
  },
  {
    slug: "theheatmap",
    text: "#TheHeatmap 192\n\n⬜🟨🟧\n🟥🟫⬛\n\nScore: 1,240\nGuesses: 12\nBest Move: 280\nHeat Density: 1.50x\n\n#PlayFootballGames",
  },
  {
    slug: "box2box",
    text: "Box2Box #Box2Box 1321\n\n1️⃣2️⃣3️⃣\n4️⃣*️⃣2️⃣\n1️⃣3️⃣2️⃣\n\nCLEARED IN: 1:42\nSCORE: 25\nLEVEL: Hard\n\n#PlayFootballGames",
  },
  {
    slug: "careerpathchallenge",
    text: "Career Path Challenge 902 3/6\n\n🔴🔴🟢\n\n#PlayFootballGames",
  },
  {
    slug: "contextinho",
    text: "#Contextinho 850 solved in 14 guesses and 2 hints\n\n🟩 4\n🟧 6\n🟥 4\n#PlayFootballGames",
  },
  {
    slug: "footballconnections",
    text: "#FootballConnections 768\n\n🟩🟩🟩🟩\n🟦🟦🟦🟦\n🟪🟪🟪🟪\n⬛⬛⬛⬛\n\n#PlayFootballGames",
  },
  {
    slug: "footballwordle",
    text: "Football Wordle 1437 3/6\n\n⚪🟡⚪⚪⚪\n🟢🟡⚪⚪⚪\n🟢🟢🟢🟢🟢\n\n#PlayFootballGames",
  },
  {
    slug: "whoateallthepies",
    text: "#WhoAteAllThePies 81 3/6\n\n⚫⬆️⬇️⚪↗️\n🟢⬆️⬇️⚪➡️\n🟢🟢🟢🟢🟢\n\n#PlayFootballGames",
  },
  {
    slug: "superdraftsoccer",
    text: "#SuperDraftSoccer Remix 1352 485 💰\n\n#PlayFootballGames\nhttps://playfootball.games/superdraft-soccer",
  },
];

describe("game registry & CI collision guard", () => {
  it("lists all registered games with unique slugs", () => {
    const publicGames = listPublicGames();
    const slugs = new Set(publicGames.map((g) => g.slug));
    expect(slugs.size).toBe(GAMES.length);
    expect(getGame("wordle")?.name).toBe("Wordle");
    expect(getGame("strands")?.name).toBe("Strands");
    expect(getGame("mini")?.name).toBe("The Mini");
    expect(getGame("pips")?.name).toBe("Pips");
    expect(getGame("crossword")?.name).toBe("Crossword");
    expect(getGame("globle")?.name).toBe("Globle");
    expect(getGame("dailyorbs")?.name).toBe("Daily Orbs");
    expect(getGame("waffle")?.name).toBe("Waffle");
    expect(getGame("quordle")?.name).toBe("Quordle");
    expect(getGame("contexto")?.name).toBe("Contexto");
    expect(getGame("octordle")?.name).toBe("Octordle");
    expect(getGame("worldle")?.name).toBe("Worldle");
    expect(getGame("travle")?.name).toBe("Travle");
    expect(getGame("timeguessr")?.name).toBe("TimeGuessr");
    expect(getGame("framed")?.name).toBe("Framed");
    expect(getGame("bandle")?.name).toBe("Bandle");
    expect(getGame("costcodle")?.name).toBe("Costcodle");
    expect(getGame("nerdle")?.name).toBe("Nerdle");
    expect(getGame("queens")?.name).toBe("Queens");
    expect(getGame("pinpoint")?.name).toBe("Pinpoint");
    expect(getGame("tango")?.name).toBe("Tango");
    expect(getGame("crossclimb")?.name).toBe("Crossclimb");
    expect(getGame("catfishing")?.name).toBe("Catfishing");
    expect(getGame("tradle")?.name).toBe("Tradle");
    expect(getGame("squaredle")?.name).toBe("Squaredle");
    expect(getGame("cluesbysam")?.name).toBe("Clues by Sam");
    expect(getGame("dailydozen")?.name).toBe("Daily Dozen");
    expect(getGame("moviegrid")?.name).toBe("Movie Grid");
    expect(getGame("movietomovie")?.name).toBe("Movie to Movie");
    expect(getGame("boxofficegame")?.name).toBe("Box-office Game");
    expect(getGame("cine2nerdle")?.name).toBe("Cine2Nerdle (Critical)");
    expect(getGame("spellcheck")?.name).toBe("Spellcheck");
    expect(getGame("puckdoku")?.name).toBe("Puckdoku");
    expect(getGame("foodguessr")?.name).toBe("Food Guessr");
    expect(getGame("scrandle")?.name).toBe("Scrandle");
    expect(getGame("moreless")?.name).toBe("More/less");
    expect(getGame("thrice")?.name).toBe("Thrice");
    expect(getGame("disorderly")?.name).toBe("Disorderly");
    expect(getGame("juxtastat")?.name).toBe("Juxtastat");
    expect(getGame("angle")?.name).toBe("Angle");
    expect(getGame("cutle")?.name).toBe("Cutle");
    expect(getGame("kindahardgolf")?.name).toBe("Kinda Hard Golf");
    expect(getGame("halfsies")?.name).toBe("Halfsies");
    expect(getGame("stackdle")?.name).toBe("Stackdle");
    expect(getGame("flipsies")?.name).toBe("Flipsies");
    expect(getGame("amountle")?.name).toBe("Amountle");
    expect(getGame("powerscadle")?.name).toBe("Powerscadle");
    expect(getGame("sizeitup")?.name).toBe("Size It Up");
    expect(getGame("fridgle")?.name).toBe("Fridgle");
    expect(getGame("songless")?.name).toBe("Songless");
    expect(getGame("21dle")?.name).toBe("21dle");
    expect(getGame("daybrix")?.name).toBe("DayBrix");
    expect(getGame("minigolfle")?.name).toBe("Minigolfle");
    expect(getGame("puttday")?.name).toBe("putt.day");
    expect(getGame("puttsies")?.name).toBe("Puttsies");
    expect(getGame("squishybilliards")?.name).toBe("Squishy Billiards");
    expect(getGame("tiltanic")?.name).toBe("Tiltanic");
    expect(getGame("umpscount")?.name).toBe("Ump's Count");
    expect(getGame("wantedle")?.name).toBe("Wantedle");
    expect(getGame("enchantworldle")?.name).toBe("Enchant Worldle");
    expect(getGame("mahjonghandle")?.name).toBe("Mahjong Handle");
    expect(getGame("pokle")?.name).toBe("Pokle");
    expect(getGame("chessle")?.name).toBe("Chessle");
    expect(getGame("chessguessr")?.name).toBe("Chessguessr");
    expect(getGame("matle")?.name).toBe("Matle");
    expect(getGame("chesscomdaily")?.name).toBe("Chess.com Daily Puzzle");
    expect(getGame("echochess")?.name).toBe("Echo Chess");
    expect(getGame("ronin")?.name).toBe("Ronin");
    expect(getGame("colorfle")?.name).toBe("Colorfle");
    expect(getGame("chroma")?.name).toBe("Chroma");
    expect(getGame("crayondle")?.name).toBe("Crayondle");
    expect(getGame("hexcodle")?.name).toBe("Hexcodle");
    expect(getGame("colordle")?.name).toBe("Colordle");
    expect(getGame("spellify")?.name).toBe("Spellify");
    expect(getGame("sudoker")?.name).toBe("Sudoker");
    expect(getGame("dialedcolor")?.name).toBe("Dialed Color");
    expect(getGame("dialedcolor2")?.name).toBe("Dialed Color2");
    expect(getGame("takes")?.name).toBe("Takes");
    expect(getGame("hexcodlemini")?.name).toBe("Hexcodle Mini");
    expect(getGame("centroid")?.name).toBe("Centroid");
    expect(getGame("dialedsound")?.name).toBe("Dialed Sound");
    expect(getGame("dialedtime")?.name).toBe("Dialed Time");
    expect(getGame("estimania")?.name).toBe("Estimania");
    expect(getGame("factual")?.name).toBe("Factual");
    expect(getGame("farout")?.name).toBe("Far Out");
    expect(getGame("guesstheangle")?.name).toBe("Guess The Angle");
    expect(getGame("guessthehouse")?.name).toBe("Guess The House");
    expect(getGame("moneyline")?.name).toBe("Moneyline");
    expect(getGame("packle")?.name).toBe("Packle");
    expect(getGame("pernight")?.name).toBe("Per Night");
    expect(getGame("timingle")?.name).toBe("Timingle");
    expect(getGame("chartle")?.name).toBe("Chartle");
    expect(getGame("energle")?.name).toBe("Energle");
    expect(getGame("electle")?.name).toBe("Electle");
    expect(getGame("flagle")?.name).toBe("Flagle");
    expect(getGame("globeiku")?.name).toBe("Globeiku");
    expect(getGame("headline")?.name).toBe("Headline");
    expect(getGame("globehoppr")?.name).toBe("GlobeHoppr");
    expect(getGame("guessthechain")?.name).toBe("Guess the Chain");
    expect(getGame("geoconnections")?.name).toBe("GeoConnections");
    expect(getGame("landmarkd")?.name).toBe("Landmarkd");
    expect(getGame("seadle")?.name).toBe("Seadle");
    expect(getGame("locatle")?.name).toBe("Locatle");
    expect(getGame("maptap")?.name).toBe("MapTap");
    expect(getGame("neighborle")?.name).toBe("Neighborle");
    expect(getGame("platedle")?.name).toBe("Platedle");
    expect(getGame("satle")?.name).toBe("Satle");
    expect(getGame("wheretaken")?.name).toBe("WhereTaken");
    expect(getGame("wheretakenusa")?.name).toBe("WhereTaken USA");
    expect(getGame("viewdle")?.name).toBe("Viewdle");
    expect(getGame("vexle")?.name).toBe("Vexle");
    expect(getGame("ripple")?.name).toBe("Ripple");
    expect(getGame("chrono")?.name).toBe("Chrono");
    expect(getGame("dailyheadlines")?.name).toBe("The Daily Headlines");
    expect(getGame("dailyakari")?.name).toBe("Daily Akari");
    expect(getGame("timelinegame")?.name).toBe("TimeLine Game");
    expect(getGame("clueraider")?.name).toBe("Clue Raider");
    expect(getGame("dothopper")?.name).toBe("Dot Hopper");
    expect(getGame("numble")?.name).toBe("Number Waffle");
    expect(getGame("kuromasu")?.name).toBe("Kuromasu");
    expect(getGame("mazele")?.name).toBe("Mazele");
    expect(getGame("oneuppuzzle")?.name).toBe("One Up Puzzle");
    expect(getGame("parlorbox")?.name).toBe("Parlor Box");
    expect(getGame("queensweep")?.name).toBe("QueenSweep");
    expect(getGame("regexle")?.name).toBe("Regexle");
    expect(getGame("equations")?.name).toBe("Equations");
    expect(getGame("mathler")?.name).toBe("Mathler");
    expect(getGame("ophex")?.name).toBe("Ophex");
    expect(getGame("numblewtf")?.name).toBe("Numble.wtf");
    expect(getGame("tally")?.name).toBe("Tally");
    expect(getGame("mentle")?.name).toBe("Mentle");
    expect(getGame("guessthemovie")?.name).toBe("Guess The Movie");
    expect(getGame("flickle")?.name).toBe("Flickle");
    expect(getGame("gifflefriends")?.name).toBe("Giffle - Friends");
    expect(getGame("gifflesimpsons")?.name).toBe("Giffle - Simpsons");
    expect(getGame("moviepyramid")?.name).toBe("Movie Pyramid");
    expect(getGame("moviesnake")?.name).toBe("Movie Snake");
    expect(getGame("wonderhop")?.name).toBe("Wonderhop");
    expect(getGame("guesstheaudio")?.name).toBe("Guess The Audio");
    expect(getGame("heardledaily")?.name).toBe("Heardle Daily");
    expect(getGame("heardlekpop")?.name).toBe("Heardle K-pop");
    expect(getGame("heardletvthemes")?.name).toBe("Heardle TV Themes");
    expect(getGame("lyricle")?.name).toBe("Lyricle");
    expect(getGame("musicle")?.name).toBe("Musicle");
    expect(getGame("musicvidle")?.name).toBe("MusicVidle");
    expect(getGame("perfectpitchpuzzle")?.name).toBe("Perfect Pitch Puzzle");
    expect(getGame("reheardle")?.name).toBe("ReHeardle");
    expect(getGame("reheardlevg")?.name).toBe("ReHeardle Video Games");
    expect(getGame("riffdle")?.name).toBe("Riffdle");
    expect(getGame("songswipe")?.name).toBe("SongSwipe");
    expect(getGame("swiftle")?.name).toBe("Swiftle");
    expect(getGame("tuneguessr")?.name).toBe("TuneGuessr");
    expect(getGame("vgbandle")?.name).toBe("Video Game Bandle");
    expect(getGame("disordle")?.name).toBe("Disordle");
    expect(getGame("doctordle")?.name).toBe("Doctordle");
    expect(getGame("dogdle")?.name).toBe("DOGDLE");
    expect(getGame("poopguessr")?.name).toBe("Poopguessr");
    expect(getGame("radiordle")?.name).toBe("Radiordle");
    expect(getGame("celtix")?.name).toBe("Celtix");
    expect(getGame("dailysalami")?.name).toBe("Daily Salami");
    expect(getGame("dialedshape")?.name).toBe("Dialed Shape");
    expect(getGame("lawndle")?.name).toBe("Lawndle");
    expect(getGame("mowkoban")?.name).toBe("Mowkoban");
    expect(getGame("carom")?.name).toBe("Carom");
    expect(getGame("numbercrunch")?.name).toBe("Number Crunch");
    expect(getGame("luckle")?.name).toBe("Luckle");
    expect(getGame("petguessr")?.name).toBe("PetGuessr");
    expect(getGame("chrononba")?.name).toBe("Chrono NBA");
    expect(getGame("chrononfl")?.name).toBe("Chrono NFL");
    expect(getGame("factlesports")?.name).toBe("Factle Sports");
    expect(getGame("icalledgame")?.name).toBe("I Called Game");
    expect(getGame("strandssports")?.name).toBe("Strands: Sports Edition");
    expect(getGame("timemachine")?.name).toBe("Time Machine (MLB)");
    expect(getGame("dailyfactorfiction")?.name).toBe("Daily Fact or Fiction");
    expect(getGame("factle")?.name).toBe("Factle");
    expect(getGame("popcultured")?.name).toBe("PopCultured");
    expect(getGame("quizl")?.name).toBe("Quizl");
    expect(getGame("thruline")?.name).toBe("Thruline");
    expect(getGame("top5trivia")?.name).toBe("Top 5");
    expect(getGame("craftconnections")?.name).toBe("Craft Connections");
    expect(getGame("guessthegame")?.name).toBe("Guess The Game");
    expect(getGame("jingle")?.name).toBe("Jingle.rs");
    expect(getGame("marathondle")?.name).toBe("Marathondle");
    expect(getGame("patchdle")?.name).toBe("Patchdle");
    expect(getGame("pikadoku")?.name).toBe("Pikadoku");
    expect(getGame("pokegrid")?.name).toBe("PokeGrid");
    expect(getGame("pufferdle")?.name).toBe("Pufferdle");
    expect(getGame("royaledle")?.name).toBe("Royaledle");
    expect(getGame("silksongdle")?.name).toBe("Silksongdle");
    expect(getGame("spiredle")?.name).toBe("Spiredle");
    expect(getGame("squirdle")?.name).toBe("Squirdle Daily");
    expect(getGame("steamdle")?.name).toBe("Steamdle");
    expect(getGame("streetfighterdle")?.name).toBe("Streetfighterdle");
    expect(getGame("weakdle")?.name).toBe("Weakdle");
    expect(getGame("zoomout")?.name).toBe("ZoomOut");
    expect(getGame("aitaguesser")?.name).toBe("AITA Guesser");
    expect(getGame("archiguessr")?.name).toBe("ArchiGuesser");
    expect(getGame("coastle")?.name).toBe("Coastle");
    expect(getGame("facedle")?.name).toBe("Facedle");
    expect(getGame("guessthebook")?.name).toBe("Guess The Book");
    expect(getGame("guessthelogo")?.name).toBe("Guess The Logo");
    expect(getGame("mirrormirror")?.name).toBe("Mirror Mirror");
    expect(getGame("morsle")?.name).toBe("Morsle");
    expect(getGame("poemdle")?.name).toBe("Poemdle");
  });

  it("auto-detects every fixture and never collides across games", () => {
    for (const fixture of SAMPLE_FIXTURES) {
      const autoDetected = parseShareText(fixture.text);
      expect(autoDetected?.gameSlug).toBe(fixture.slug);

      for (const game of GAMES) {
        const result = game.parse(fixture.text);
        if (game.slug === fixture.slug) {
          expect(result).not.toBeNull();
        } else {
          expect(result).toBeNull();
        }
      }
    }
  });

  it("derives exact historical puzzleDate for archive vs current puzzles and parses multi-game clipboard pastes", () => {
    const combined = SAMPLE_FIXTURES.map((f) => f.text).join("\n\n");
    const parsed = parseMultipleShareTexts(combined);

    expect(parsed).toHaveLength(SAMPLE_FIXTURES.length);
    expect(parsed.find((p) => p.gameSlug === "wordle")?.puzzleDate).toBe("2024-11-15");
    expect(parsed.find((p) => p.gameSlug === "connections")?.puzzleDate).toBe("2024-11-15");
    expect(parsed.find((p) => p.gameSlug === "strands")?.puzzleDate).toBe("2024-11-14");
    expect(parsed.find((p) => p.gameSlug === "mini")?.puzzleDate).toBe("2026-11-18");
    const pips = parsed.find((p) => p.gameSlug === "pips");
    expect(pips?.puzzleDate).toBe("2026-11-18");
    expect(pips?.score).toBe(101);
    expect(pips?.summaryLabel).toBe("1:41 (3/3)");
    expect(parsed.find((p) => p.gameSlug === "crossword")?.puzzleDate).toBe("2026-11-18");
    expect(parsed.find((p) => p.gameSlug === "krillion")?.puzzleDate).toBe("2026-11-18");
    expect(parsed.find((p) => p.gameSlug === "fermi")?.puzzleDate).toBe("2026-11-18");
    const globle = parsed.find((p) => p.gameSlug === "globle");
    expect(globle?.puzzleDate).toBe("2026-11-18");
    expect(globle?.score).toBe(11);
    const dailyorbs = parsed.find((p) => p.gameSlug === "dailyorbs");
    expect(dailyorbs?.puzzleDate).toBe("2026-11-12");
    expect(dailyorbs?.score).toBe(11);
    expect(dailyorbs?.won).toBe(true);
    const waffle = parsed.find((p) => p.gameSlug === "waffle");
    expect(waffle?.puzzleDate).toBe("2026-09-19");
    expect(waffle?.score).toBe(4);
    expect(waffle?.won).toBe(true);
    const quordle = parsed.find((p) => p.gameSlug === "quordle");
    expect(quordle?.puzzleDate).toBe("2026-11-18");
    expect(quordle?.score).toBe(25);
    expect(quordle?.won).toBe(true);
    const contexto = parsed.find((p) => p.gameSlug === "contexto");
    expect(contexto?.puzzleDate).toBe("2026-11-18");
    expect(contexto?.score).toBe(24);
    expect(contexto?.won).toBe(true);
    const octordle = parsed.find((p) => p.gameSlug === "octordle");
    expect(octordle?.puzzleDate).toBe("2026-11-18");
    expect(octordle?.score).toBe(67);
    expect(octordle?.won).toBe(true);
    const worldle = parsed.find((p) => p.gameSlug === "worldle");
    expect(worldle?.puzzleDate).toBe("2026-11-18");
    expect(worldle?.score).toBe(3);
    expect(worldle?.won).toBe(true);
    const travle = parsed.find((p) => p.gameSlug === "travle");
    expect(travle?.puzzleDate).toBe("2026-11-18");
    expect(travle?.score).toBe(0);
    expect(travle?.won).toBe(true);
    const timeguessr = parsed.find((p) => p.gameSlug === "timeguessr");
    expect(timeguessr?.puzzleDate).toBe("2026-11-18");
    expect(timeguessr?.score).toBe(42350);
    expect(timeguessr?.won).toBe(true);
    const framed = parsed.find((p) => p.gameSlug === "framed");
    expect(framed?.puzzleDate).toBe("2026-11-18");
    expect(framed?.score).toBe(3);
    expect(framed?.won).toBe(true);
    const bandle = parsed.find((p) => p.gameSlug === "bandle");
    expect(bandle?.puzzleDate).toBe("2026-11-18");
    expect(bandle?.score).toBe(3);
    expect(bandle?.won).toBe(true);
    const costcodle = parsed.find((p) => p.gameSlug === "costcodle");
    expect(costcodle?.puzzleDate).toBe("2026-11-18");
    expect(costcodle?.score).toBe(3);
    expect(costcodle?.won).toBe(true);
    const nerdle = parsed.find((p) => p.gameSlug === "nerdle");
    expect(nerdle?.puzzleDate).toBe("2026-11-18");
    expect(nerdle?.score).toBe(3);
    expect(nerdle?.won).toBe(true);
    const queens = parsed.find((p) => p.gameSlug === "queens");
    expect(queens?.puzzleDate).toBe("2026-11-18");
    expect(queens?.score).toBe(34);
    expect(queens?.won).toBe(true);
    const pinpoint = parsed.find((p) => p.gameSlug === "pinpoint");
    expect(pinpoint?.puzzleDate).toBe("2026-11-18");
    expect(pinpoint?.score).toBe(2);
    expect(pinpoint?.won).toBe(true);
    const tango = parsed.find((p) => p.gameSlug === "tango");
    expect(tango?.puzzleDate).toBe("2026-11-18");
    expect(tango?.score).toBe(48);
    expect(tango?.won).toBe(true);
    const crossclimb = parsed.find((p) => p.gameSlug === "crossclimb");
    expect(crossclimb?.puzzleDate).toBe("2026-11-18");
    expect(crossclimb?.score).toBe(72);
    expect(crossclimb?.won).toBe(true);
    const catfishing = parsed.find((p) => p.gameSlug === "catfishing");
    expect(catfishing?.puzzleDate).toBe("2026-11-18");
    expect(catfishing?.score).toBe(7.5);
    expect(catfishing?.won).toBe(true);
    const tradle = parsed.find((p) => p.gameSlug === "tradle");
    expect(tradle?.puzzleDate).toBe("2026-11-18");
    expect(tradle?.score).toBe(4);
    expect(tradle?.won).toBe(true);
    const squaredle = parsed.find((p) => p.gameSlug === "squaredle");
    expect(squaredle?.puzzleDate).toBe("2026-11-18");
    expect(squaredle?.score).toBe(252);
    expect(squaredle?.won).toBe(true);
    const dailydozen = parsed.find((p) => p.gameSlug === "dailydozen");
    expect(dailydozen?.puzzleDate).toBe("2026-11-18");
    expect(dailydozen?.score).toBe(785);
    expect(dailydozen?.won).toBe(true);
    const moviegrid = parsed.find((p) => p.gameSlug === "moviegrid");
    expect(moviegrid?.puzzleDate).toBe("2026-11-18");
    expect(moviegrid?.score).toBe(642);
    expect(moviegrid?.won).toBe(true);
    const movietomovie = parsed.find((p) => p.gameSlug === "movietomovie");
    expect(movietomovie?.score).toBe(2);
    expect(movietomovie?.won).toBe(true);
    expect(movietomovie?.puzzleTitle).toBe("Deadpool (2016) ➡ Pulp Fiction (1994)");
    const boxofficegame = parsed.find((p) => p.gameSlug === "boxofficegame");
    expect(boxofficegame?.score).toBe(830);
    expect(boxofficegame?.won).toBe(true);
    expect(boxofficegame?.puzzleTitle).toBe("May 17, 1991");
    const cine2nerdle = parsed.find((p) => p.gameSlug === "cine2nerdle");
    expect(cine2nerdle?.puzzleDate).toBe("2026-11-18");
    expect(cine2nerdle?.score).toBe(16);
    expect(cine2nerdle?.won).toBe(true);
    const spellcheck = parsed.find((p) => p.gameSlug === "spellcheck");
    expect(spellcheck?.puzzleDate).toBe("2026-11-18");
    expect(spellcheck?.score).toBe(10);
    expect(spellcheck?.won).toBe(true);
    const puckdoku = parsed.find((p) => p.gameSlug === "puckdoku");
    expect(puckdoku?.puzzleDate).toBe("2026-11-18");
    expect(puckdoku?.score).toBe(8);
    expect(puckdoku?.won).toBe(true);
    const foodguessr = parsed.find((p) => p.gameSlug === "foodguessr");
    expect(foodguessr?.puzzleDate).toBe("2026-11-18");
    expect(foodguessr?.score).toBe(12450);
    expect(foodguessr?.won).toBe(true);
    const scrandle = parsed.find((p) => p.gameSlug === "scrandle");
    expect(scrandle?.puzzleDate).toBe("2026-11-18");
    expect(scrandle?.score).toBe(9);
    expect(scrandle?.won).toBe(true);
    const moreless = parsed.find((p) => p.gameSlug === "moreless");
    expect(moreless?.puzzleDate).toBe("2026-11-18");
    expect(moreless?.score).toBe(18);
    expect(moreless?.won).toBe(true);
    const thrice = parsed.find((p) => p.gameSlug === "thrice");
    expect(thrice?.puzzleDate).toBe("2026-11-18");
    expect(thrice?.score).toBe(11);
    expect(thrice?.won).toBe(true);
    const disorderly = parsed.find((p) => p.gameSlug === "disorderly");
    expect(disorderly?.score).toBe(4);
    expect(disorderly?.won).toBe(true);
    expect(disorderly?.puzzleTitle).toBe(
      "Order these movies from oldest to newest",
    );
    const juxtastat = parsed.find((p) => p.gameSlug === "juxtastat");
    expect(juxtastat?.puzzleDate).toBe("2026-11-18");
    expect(juxtastat?.score).toBe(4);
    expect(juxtastat?.won).toBe(true);
    const angle = parsed.find((p) => p.gameSlug === "angle");
    expect(angle?.puzzleDate).toBe("2026-11-18");
    expect(angle?.score).toBe(3);
    expect(angle?.won).toBe(true);
    const cutle = parsed.find((p) => p.gameSlug === "cutle");
    expect(cutle?.puzzleDate).toBe("2026-11-18");
    expect(cutle?.score).toBe(50);
    expect(cutle?.won).toBe(true);
    const kindahardgolf = parsed.find((p) => p.gameSlug === "kindahardgolf");
    expect(kindahardgolf?.puzzleDate).toBe("2026-11-18");
    expect(kindahardgolf?.score).toBe(14);
    expect(kindahardgolf?.won).toBe(true);
    const halfsies = parsed.find((p) => p.gameSlug === "halfsies");
    expect(halfsies?.puzzleDate).toBe("2026-11-18");
    expect(halfsies?.score).toBe(2.4);
    expect(halfsies?.won).toBe(true);
    const stackdle = parsed.find((p) => p.gameSlug === "stackdle");
    expect(stackdle?.puzzleDate).toBe("2026-11-18");
    expect(stackdle?.score).toBe(48.2);
    expect(stackdle?.won).toBe(true);
    const flipsies = parsed.find((p) => p.gameSlug === "flipsies");
    expect(flipsies?.puzzleDate).toBe("2026-11-18");
    expect(flipsies?.score).toBe(1050);
    expect(flipsies?.won).toBe(true);
    const amountle = parsed.find((p) => p.gameSlug === "amountle");
    expect(amountle?.puzzleDate).toBe("2026-11-18");
    expect(amountle?.score).toBe(442);
    expect(amountle?.won).toBe(true);
    const powerscadle = parsed.find((p) => p.gameSlug === "powerscadle");
    expect(powerscadle?.puzzleDate).toBe("2026-11-18");
    expect(powerscadle?.score).toBe(8);
    expect(powerscadle?.won).toBe(true);
    const sizeitup = parsed.find((p) => p.gameSlug === "sizeitup");
    expect(sizeitup?.puzzleDate).toBe("2026-11-18");
    expect(sizeitup?.score).toBe(425);
    expect(sizeitup?.won).toBe(true);
    const fridgle = parsed.find((p) => p.gameSlug === "fridgle");
    expect(fridgle?.puzzleDate).toBe("2026-11-18");
    expect(fridgle?.score).toBe(1);
    expect(fridgle?.won).toBe(true);
    const songless = parsed.find((p) => p.gameSlug === "songless");
    expect(songless?.puzzleDate).toBe("2026-11-18");
    expect(songless?.score).toBe(3);
    expect(songless?.won).toBe(true);
    const twentyOnedle = parsed.find((p) => p.gameSlug === "21dle");
    expect(twentyOnedle?.puzzleDate).toBe("2026-12-18");
    expect(twentyOnedle?.score).toBe(19);
    expect(twentyOnedle?.won).toBe(true);
    const daybrix = parsed.find((p) => p.gameSlug === "daybrix");
    expect(daybrix?.puzzleDate).toBe("2026-11-18");
    expect(daybrix?.score).toBe(42.3);
    expect(daybrix?.won).toBe(true);
    const minigolfle = parsed.find((p) => p.gameSlug === "minigolfle");
    expect(minigolfle?.puzzleDate).toBe("2026-11-18");
    expect(minigolfle?.score).toBe(9);
    expect(minigolfle?.won).toBe(true);
    const puttday = parsed.find((p) => p.gameSlug === "puttday");
    expect(puttday?.puzzleDate).toBe("2026-11-18");
    expect(puttday?.score).toBe(3);
    expect(puttday?.won).toBe(true);
    const puttsies = parsed.find((p) => p.gameSlug === "puttsies");
    expect(puttsies?.puzzleDate).toBe("2026-11-18");
    expect(puttsies?.score).toBe(24);
    expect(puttsies?.won).toBe(true);
    const squishy = parsed.find((p) => p.gameSlug === "squishybilliards");
    expect(squishy?.puzzleDate).toBe("2026-11-18");
    expect(squishy?.score).toBe(6);
    expect(squishy?.won).toBe(true);
    const tiltanic = parsed.find((p) => p.gameSlug === "tiltanic");
    expect(tiltanic?.puzzleDate).toBe("2026-11-18");
    expect(tiltanic?.score).toBe(14);
    expect(tiltanic?.won).toBe(true);
    const umpscount = parsed.find((p) => p.gameSlug === "umpscount");
    expect(umpscount?.puzzleDate).toBe("2026-12-07");
    expect(umpscount?.score).toBe(42);
    expect(umpscount?.won).toBe(true);
    const wantedle = parsed.find((p) => p.gameSlug === "wantedle");
    expect(wantedle?.puzzleDate).toBe("2026-11-18");
    expect(wantedle?.score).toBe(4.2);
    expect(wantedle?.won).toBe(true);
    const enchant = parsed.find((p) => p.gameSlug === "enchantworldle");
    expect(enchant?.puzzleDate).toBe("2026-11-18");
    expect(enchant?.score).toBe(3);
    expect(enchant?.won).toBe(true);
    const mahjong = parsed.find((p) => p.gameSlug === "mahjonghandle");
    expect(mahjong?.puzzleDate).toBe("2026-11-18");
    expect(mahjong?.score).toBe(3);
    expect(mahjong?.won).toBe(true);
    const pokle = parsed.find((p) => p.gameSlug === "pokle");
    expect(pokle?.puzzleDate).toBe("2026-11-18");
    expect(pokle?.score).toBe(3);
    expect(pokle?.won).toBe(true);
    const chessle = parsed.find((p) => p.gameSlug === "chessle");
    expect(chessle?.puzzleDate).toBe("2026-11-18");
    expect(chessle?.score).toBe(3);
    expect(chessle?.won).toBe(true);
    const chessguessr = parsed.find((p) => p.gameSlug === "chessguessr");
    expect(chessguessr?.puzzleDate).toBe("2026-11-18");
    expect(chessguessr?.score).toBe(3);
    expect(chessguessr?.won).toBe(true);
    const matle = parsed.find((p) => p.gameSlug === "matle");
    expect(matle?.puzzleDate).toBe("2026-11-18");
    expect(matle?.score).toBe(3);
    expect(matle?.won).toBe(true);
    const chesscom = parsed.find((p) => p.gameSlug === "chesscomdaily");
    expect(chesscom?.puzzleDate).toBe("2026-11-18");
    expect(chesscom?.score).toBe(5);
    expect(chesscom?.won).toBe(true);
    const echochess = parsed.find((p) => p.gameSlug === "echochess");
    expect(echochess?.puzzleDate).toBe("2026-11-18");
    expect(echochess?.score).toBe(7);
    expect(echochess?.won).toBe(true);
    const ronin = parsed.find((p) => p.gameSlug === "ronin");
    expect(ronin?.puzzleDate).toBe("2026-11-18");
    expect(ronin?.won).toBe(true);
    const colorfle = parsed.find((p) => p.gameSlug === "colorfle");
    expect(colorfle?.puzzleDate).toBe("2026-11-18");
    expect(colorfle?.score).toBe(3);
    expect(colorfle?.won).toBe(true);
    const chroma = parsed.find((p) => p.gameSlug === "chroma");
    expect(chroma?.puzzleDate).toBe("2026-11-18");
    expect(chroma?.score).toBe(4);
    expect(chroma?.won).toBe(true);
    const crayondle = parsed.find((p) => p.gameSlug === "crayondle");
    expect(crayondle?.puzzleDate).toBe("2026-11-18");
    expect(crayondle?.score).toBe(91);
    expect(crayondle?.won).toBe(true);
    const hexcodle = parsed.find((p) => p.gameSlug === "hexcodle");
    expect(hexcodle?.puzzleDate).toBe("2026-11-18");
    expect(hexcodle?.score).toBe(89);
    expect(hexcodle?.won).toBe(true);
    const colordle = parsed.find((p) => p.gameSlug === "colordle");
    expect(colordle?.puzzleDate).toBe("2026-11-18");
    expect(colordle?.score).toBe(4);
    expect(colordle?.won).toBe(true);
    const spellify = parsed.find((p) => p.gameSlug === "spellify");
    expect(spellify?.puzzleDate).toBe("2026-11-18");
    expect(spellify?.score).toBe(2);
    expect(spellify?.won).toBe(true);
    const sudoker = parsed.find((p) => p.gameSlug === "sudoker");
    expect(sudoker?.puzzleDate).toBe("2026-11-18");
    expect(sudoker?.score).toBe(92.45);
    expect(sudoker?.won).toBe(true);
    const dialedcolor = parsed.find((p) => p.gameSlug === "dialedcolor");
    expect(dialedcolor?.puzzleDate).toBe("2026-11-18");
    expect(dialedcolor?.score).toBe(42.3);
    expect(dialedcolor?.won).toBe(true);
    const dialedcolor2 = parsed.find((p) => p.gameSlug === "dialedcolor2");
    expect(dialedcolor2?.puzzleDate).toBe("2026-11-18");
    expect(dialedcolor2?.score).toBe(41.8);
    expect(dialedcolor2?.won).toBe(true);
    const takes = parsed.find((p) => p.gameSlug === "takes");
    expect(takes?.puzzleDate).toBe("2026-11-18");
    expect(takes?.score).toBe(3);
    expect(takes?.won).toBe(true);
    const hexcodlemini = parsed.find((p) => p.gameSlug === "hexcodlemini");
    expect(hexcodlemini?.puzzleDate).toBe("2026-11-18");
    expect(hexcodlemini?.score).toBe(92);
    expect(hexcodlemini?.won).toBe(true);
    const centroid = parsed.find((p) => p.gameSlug === "centroid");
    expect(centroid?.puzzleDate).toBe("2026-11-18");
    expect(centroid?.score).toBe(24);
    expect(centroid?.won).toBe(true);
    const dialedsound = parsed.find((p) => p.gameSlug === "dialedsound");
    expect(dialedsound?.puzzleDate).toBe("2026-11-18");
    expect(dialedsound?.score).toBe(44.1);
    expect(dialedsound?.won).toBe(true);
    const dialedtime = parsed.find((p) => p.gameSlug === "dialedtime");
    expect(dialedtime?.puzzleDate).toBe("2026-11-18");
    expect(dialedtime?.score).toBe(39.75);
    expect(dialedtime?.won).toBe(true);
    const estimania = parsed.find((p) => p.gameSlug === "estimania");
    expect(estimania?.puzzleDate).toBe("2026-11-18");
    expect(estimania?.score).toBe(390);
    expect(estimania?.won).toBe(true);
    const factual = parsed.find((p) => p.gameSlug === "factual");
    expect(factual?.puzzleDate).toBe("2026-11-18");
    expect(factual?.score).toBe(461);
    expect(factual?.won).toBe(true);
    const farout = parsed.find((p) => p.gameSlug === "farout");
    expect(farout?.puzzleDate).toBe("2026-11-18");
    expect(farout?.score).toBe(84);
    expect(farout?.won).toBe(true);
    const gta = parsed.find((p) => p.gameSlug === "guesstheangle");
    expect(gta?.puzzleDate).toBe("2026-11-18");
    expect(gta?.score).toBe(3);
    expect(gta?.won).toBe(true);
    const gth = parsed.find((p) => p.gameSlug === "guessthehouse");
    expect(gth?.puzzleDate).toBe("2026-11-18");
    expect(gth?.score).toBe(4);
    expect(gth?.won).toBe(true);
    const moneyline = parsed.find((p) => p.gameSlug === "moneyline");
    expect(moneyline?.puzzleDate).toBe("2026-11-18");
    expect(moneyline?.score).toBe(760);
    expect(moneyline?.won).toBe(true);
    const packle = parsed.find((p) => p.gameSlug === "packle");
    expect(packle?.puzzleDate).toBe("2026-11-18");
    expect(packle?.score).toBe(3);
    expect(packle?.won).toBe(true);
    const pernight = parsed.find((p) => p.gameSlug === "pernight");
    expect(pernight?.puzzleDate).toBe("2026-11-18");
    expect(pernight?.score).toBe(4);
    expect(pernight?.won).toBe(true);
    const timingle = parsed.find((p) => p.gameSlug === "timingle");
    expect(timingle?.puzzleDate).toBe("2026-11-18");
    expect(timingle?.score).toBe(0.15);
    expect(timingle?.won).toBe(true);
    const chartle = parsed.find((p) => p.gameSlug === "chartle");
    expect(chartle?.puzzleDate).toBe("2026-11-18");
    expect(chartle?.score).toBe(3);
    expect(chartle?.won).toBe(true);
    const energle = parsed.find((p) => p.gameSlug === "energle");
    expect(energle?.puzzleDate).toBe("2026-11-18");
    expect(energle?.score).toBe(4);
    expect(energle?.won).toBe(true);
    const electle = parsed.find((p) => p.gameSlug === "electle");
    expect(electle?.puzzleDate).toBe("2026-11-18");
    expect(electle?.score).toBe(3);
    expect(electle?.won).toBe(true);
    const flagle = parsed.find((p) => p.gameSlug === "flagle");
    expect(flagle?.puzzleDate).toBe("2026-11-18");
    expect(flagle?.score).toBe(4);
    expect(flagle?.won).toBe(true);
    const globeiku = parsed.find((p) => p.gameSlug === "globeiku");
    expect(globeiku?.puzzleDate).toBe("2026-11-18");
    expect(globeiku?.score).toBe(3);
    expect(globeiku?.won).toBe(true);
    const headline = parsed.find((p) => p.gameSlug === "headline");
    expect(headline?.puzzleDate).toBe("2026-11-18");
    expect(headline?.score).toBe(4250);
    expect(headline?.won).toBe(true);
    const globehoppr = parsed.find((p) => p.gameSlug === "globehoppr");
    expect(globehoppr?.puzzleDate).toBe("2026-11-18");
    expect(globehoppr?.score).toBe(4);
    expect(globehoppr?.won).toBe(true);
    const gtc = parsed.find((p) => p.gameSlug === "guessthechain");
    expect(gtc?.puzzleDate).toBe("2026-11-18");
    expect(gtc?.score).toBe(4);
    expect(gtc?.won).toBe(true);
    const gc = parsed.find((p) => p.gameSlug === "geoconnections");
    expect(gc?.puzzleDate).toBe("2026-11-18");
    expect(gc?.score).toBe(1);
    expect(gc?.won).toBe(true);
    const ld = parsed.find((p) => p.gameSlug === "landmarkd");
    expect(ld?.puzzleDate).toBe("2026-11-18");
    expect(ld?.score).toBe(3);
    expect(ld?.won).toBe(true);
    const sd = parsed.find((p) => p.gameSlug === "seadle");
    expect(sd?.puzzleDate).toBe("2026-11-18");
    expect(sd?.score).toBe(4);
    expect(sd?.won).toBe(true);
    const lc = parsed.find((p) => p.gameSlug === "locatle");
    expect(lc?.puzzleDate).toBe("2026-11-18");
    expect(lc?.score).toBe(3);
    expect(lc?.won).toBe(true);
    const mt = parsed.find((p) => p.gameSlug === "maptap");
    expect(mt?.puzzleDate).toBe("2026-11-18");
    expect(mt?.score).toBe(430);
    expect(mt?.won).toBe(true);
    const nb = parsed.find((p) => p.gameSlug === "neighborle");
    expect(nb?.puzzleDate).toBe("2026-11-18");
    expect(nb?.score).toBe(1);
    expect(nb?.won).toBe(true);
    const pl = parsed.find((p) => p.gameSlug === "platedle");
    expect(pl?.puzzleDate).toBe("2026-11-18");
    expect(pl?.score).toBe(4);
    expect(pl?.won).toBe(true);
    const st = parsed.find((p) => p.gameSlug === "satle");
    expect(st?.puzzleDate).toBe("2026-11-18");
    expect(st?.score).toBe(4);
    expect(st?.won).toBe(true);
    const wt = parsed.find((p) => p.gameSlug === "wheretaken");
    expect(wt?.puzzleDate).toBe("2026-11-18");
    expect(wt?.score).toBe(4);
    expect(wt?.won).toBe(true);
    const wu = parsed.find((p) => p.gameSlug === "wheretakenusa");
    expect(wu?.puzzleDate).toBe("2026-11-18");
    expect(wu?.score).toBe(3);
    expect(wu?.won).toBe(true);
    const vw = parsed.find((p) => p.gameSlug === "viewdle");
    expect(vw?.puzzleDate).toBe("2026-11-18");
    expect(vw?.score).toBe(3);
    expect(vw?.won).toBe(true);
    const vx = parsed.find((p) => p.gameSlug === "vexle");
    expect(vx?.puzzleNumber).toBe(12);
    expect(vx?.score).toBe(3);
    expect(vx?.won).toBe(true);
    const rp = parsed.find((p) => p.gameSlug === "ripple");
    expect(rp?.puzzleDate).toBe("2026-11-18");
    expect(rp?.score).toBe(250);
    expect(rp?.won).toBe(true);
    const ch = parsed.find((p) => p.gameSlug === "chrono");
    expect(ch?.puzzleNumber).toBe(1420);
    expect(ch?.score).toBe(2);
    expect(ch?.won).toBe(true);
    const dh = parsed.find((p) => p.gameSlug === "dailyheadlines");
    expect(dh?.puzzleDate).toBe("2026-11-18");
    expect(dh?.score).toBe(412);
    expect(dh?.won).toBe(true);
    const da = parsed.find((p) => p.gameSlug === "dailyakari");
    expect(da?.puzzleDate).toBe("2026-11-18");
    expect(da?.score).toBe(102);
    expect(da?.won).toBe(true);
    const tl = parsed.find((p) => p.gameSlug === "timelinegame");
    expect(tl?.puzzleDate).toBe("2026-11-18");
    expect(tl?.score).toBe(4);
    const cr = parsed.find((p) => p.gameSlug === "clueraider");
    expect(cr?.puzzleDate).toBe("2026-11-18");
    expect(cr?.score).toBe(83);
    expect(cr?.won).toBe(true);
    const dh2 = parsed.find((p) => p.gameSlug === "dothopper");
    expect(dh2?.puzzleDate).toBe("2026-11-18");
    expect(dh2?.score).toBe(1);
    expect(dh2?.won).toBe(true);
    const nm = parsed.find((p) => p.gameSlug === "numble");
    expect(nm?.puzzleNumber).toBe(150);
    expect(nm?.score).toBe(4);
    expect(nm?.won).toBe(true);
    const kr2 = parsed.find((p) => p.gameSlug === "kuromasu");
    expect(kr2?.puzzleNumber).toBe(240);
    expect(kr2?.score).toBe(102);
    expect(kr2?.won).toBe(true);
    const mz = parsed.find((p) => p.gameSlug === "mazele");
    expect(mz?.puzzleDate).toBe("2026-11-18");
    expect(mz?.score).toBe(2);
    expect(mz?.won).toBe(true);
    const ou = parsed.find((p) => p.gameSlug === "oneuppuzzle");
    expect(ou?.puzzleDate).toBe("2026-11-18");
    expect(ou?.score).toBe(102);
    expect(ou?.won).toBe(true);
    const pb = parsed.find((p) => p.gameSlug === "parlorbox");
    expect(pb?.puzzleNumber).toBe(150);
    expect(pb?.score).toBe(3);
    const qsw = parsed.find((p) => p.gameSlug === "queensweep");
    expect(qsw?.puzzleDate).toBe("2026-11-18");
    expect(qsw?.score).toBe(84);
    expect(qsw?.won).toBe(true);
    const rx = parsed.find((p) => p.gameSlug === "regexle");
    expect(rx?.puzzleNumber).toBe(142);
    expect(rx?.score).toBe(102);
    expect(rx?.won).toBe(true);
    const eq = parsed.find((p) => p.gameSlug === "equations");
    expect(eq?.puzzleNumber).toBe(412);
    expect(eq?.score).toBe(2);
    const ml = parsed.find((p) => p.gameSlug === "mathler");
    expect(ml?.puzzleDate).toBe("2026-11-18");
    expect(ml?.score).toBe(3);
    expect(ml?.won).toBe(true);
    const ox = parsed.find((p) => p.gameSlug === "ophex");
    expect(ox?.puzzleNumber).toBe(607);
    expect(ox?.puzzleDate).toBe("2026-12-23");
    expect(ox?.won).toBe(true);
    const nw = parsed.find((p) => p.gameSlug === "numblewtf");
    expect(nw?.puzzleNumber).toBe(1774);
    expect(nw?.puzzleDate).toBe("2026-12-23");
    expect(nw?.score).toBe(5);
    expect(nw?.won).toBe(true);
    const tly = parsed.find((p) => p.gameSlug === "tally");
    expect(tly?.puzzleNumber).toBe(519);
    expect(tly?.puzzleDate).toBe("2026-12-23");
    expect(tly?.score).toBe(1);
    expect(tly?.won).toBe(true);
    const mn = parsed.find((p) => p.gameSlug === "mentle");
    expect(mn?.puzzleNumber).toBe(95);
    expect(mn?.puzzleDate).toBe("2026-12-23");
    expect(mn?.score).toBe(95);
    expect(mn?.won).toBe(true);
    const gtm = parsed.find((p) => p.gameSlug === "guessthemovie");
    expect(gtm?.puzzleNumber).toBe(812);
    expect(gtm?.puzzleDate).toBe("2026-12-23");
    expect(gtm?.score).toBe(3);
    expect(gtm?.won).toBe(true);
    const flk = parsed.find((p) => p.gameSlug === "flickle");
    expect(flk?.puzzleNumber).toBe(1716);
    expect(flk?.puzzleDate).toBe("2026-12-23");
    expect(flk?.score).toBe(3);
    expect(flk?.won).toBe(true);
    const gf = parsed.find((p) => p.gameSlug === "gifflefriends");
    expect(gf?.puzzleNumber).toBe(1282);
    expect(gf?.puzzleDate).toBe("2026-12-23");
    expect(gf?.score).toBe(3);
    expect(gf?.won).toBe(true);
    const gs = parsed.find((p) => p.gameSlug === "gifflesimpsons");
    expect(gs?.puzzleNumber).toBe(1033);
    expect(gs?.puzzleDate).toBe("2026-12-23");
    expect(gs?.score).toBe(3);
    expect(gs?.won).toBe(true);
    const mp = parsed.find((p) => p.gameSlug === "moviepyramid");
    expect(mp?.puzzleDate).toBe("2026-12-23");
    expect(mp?.score).toBe(540);
    expect(mp?.won).toBe(true);
    const ms = parsed.find((p) => p.gameSlug === "moviesnake");
    expect(ms?.puzzleDate).toBe("2026-12-23");
    expect(ms?.score).toBe(610);
    expect(ms?.won).toBe(true);
    const wh = parsed.find((p) => p.gameSlug === "wonderhop");
    expect(wh?.puzzleNumber).toBe(80);
    expect(wh?.puzzleDate).toBe("2026-12-23");
    expect(wh?.score).toBe(560);
    expect(wh?.won).toBe(true);
    const gtau = parsed.find((p) => p.gameSlug === "guesstheaudio");
    expect(gtau?.puzzleNumber).toBe(1330);
    expect(gtau?.puzzleDate).toBe("2026-12-23");
    expect(gtau?.score).toBe(3);
    expect(gtau?.won).toBe(true);
    const hdi = parsed.find((p) => p.gameSlug === "heardledaily");
    expect(hdi?.puzzleDate).toBe("2026-12-24");
    expect(hdi?.score).toBe(3);
    expect(hdi?.won).toBe(true);
    const hkp = parsed.find((p) => p.gameSlug === "heardlekpop");
    expect(hkp?.puzzleNumber).toBe(1519);
    expect(hkp?.puzzleDate).toBe("2026-12-24");
    expect(hkp?.score).toBe(3);
    expect(hkp?.won).toBe(true);
    const htv = parsed.find((p) => p.gameSlug === "heardletvthemes");
    expect(htv?.puzzleNumber).toBe(1119);
    expect(htv?.puzzleDate).toBe("2026-12-24");
    expect(htv?.score).toBe(3);
    expect(htv?.won).toBe(true);
    const lyr = parsed.find((p) => p.gameSlug === "lyricle");
    expect(lyr?.puzzleNumber).toBe(1705);
    expect(lyr?.puzzleDate).toBe("2026-12-24");
    expect(lyr?.score).toBe(3);
    expect(lyr?.won).toBe(true);
    const msc = parsed.find((p) => p.gameSlug === "musicle");
    expect(msc?.puzzleNumber).toBe(1778);
    expect(msc?.puzzleDate).toBe("2026-12-24");
    expect(msc?.score).toBe(2);
    expect(msc?.won).toBe(true);
    const mvd = parsed.find((p) => p.gameSlug === "musicvidle");
    expect(mvd?.puzzleNumber).toBe(1702);
    expect(mvd?.puzzleDate).toBe("2026-12-24");
    expect(mvd?.score).toBe(3);
    expect(mvd?.won).toBe(true);
    const ppp = parsed.find((p) => p.gameSlug === "perfectpitchpuzzle");
    expect(ppp?.puzzleNumber).toBe(1237);
    expect(ppp?.puzzleDate).toBe("2026-12-24");
    expect(ppp?.score).toBe(3);
    expect(ppp?.won).toBe(true);
    const rhd = parsed.find((p) => p.gameSlug === "reheardle");
    expect(rhd?.puzzleNumber).toBe(54);
    expect(rhd?.puzzleDate).toBe("2026-12-24");
    expect(rhd?.score).toBe(3);
    expect(rhd?.won).toBe(true);
    const rhv = parsed.find((p) => p.gameSlug === "reheardlevg");
    expect(rhv?.puzzleNumber).toBe(1347);
    expect(rhv?.puzzleDate).toBe("2026-12-24");
    expect(rhv?.score).toBe(3);
    expect(rhv?.won).toBe(true);
    const rfd = parsed.find((p) => p.gameSlug === "riffdle");
    expect(rfd?.puzzleNumber).toBe(201);
    expect(rfd?.puzzleDate).toBe("2026-12-24");
    expect(rfd?.score).toBe(3);
    expect(rfd?.won).toBe(true);
    const ssw = parsed.find((p) => p.gameSlug === "songswipe");
    expect(ssw?.puzzleNumber).toBe(1131);
    expect(ssw?.puzzleDate).toBe("2026-12-24");
    expect(ssw?.score).toBe(8);
    expect(ssw?.won).toBe(true);
    const swl = parsed.find((p) => p.gameSlug === "swiftle");
    expect(swl?.puzzleNumber).toBe(1745);
    expect(swl?.puzzleDate).toBe("2026-12-24");
    expect(swl?.score).toBe(3);
    expect(swl?.won).toBe(true);
    const tng = parsed.find((p) => p.gameSlug === "tuneguessr");
    expect(tng?.puzzleNumber).toBe(317);
    expect(tng?.puzzleDate).toBe("2026-12-24");
    expect(tng?.score).toBe(3);
    expect(tng?.won).toBe(true);
    const vgb = parsed.find((p) => p.gameSlug === "vgbandle");
    expect(vgb?.puzzleNumber).toBe(929);
    expect(vgb?.puzzleDate).toBe("2026-12-24");
    expect(vgb?.score).toBe(3);
    expect(vgb?.won).toBe(true);
    const dsd = parsed.find((p) => p.gameSlug === "disordle");
    expect(dsd?.puzzleNumber).toBe(236);
    expect(dsd?.puzzleDate).toBe("2026-12-24");
    expect(dsd?.score).toBe(72);
    expect(dsd?.won).toBe(true);
    const dct = parsed.find((p) => p.gameSlug === "doctordle");
    expect(dct?.puzzleNumber).toBe(526);
    expect(dct?.puzzleDate).toBe("2026-12-24");
    expect(dct?.score).toBe(3);
    expect(dct?.won).toBe(true);
    const dgl = parsed.find((p) => p.gameSlug === "dogdle");
    expect(dgl?.puzzleNumber).toBe(722);
    expect(dgl?.puzzleDate).toBe("2026-12-24");
    expect(dgl?.score).toBe(3);
    expect(dgl?.won).toBe(true);
    const ppg = parsed.find((p) => p.gameSlug === "poopguessr");
    expect(ppg?.puzzleNumber).toBe(207);
    expect(ppg?.puzzleDate).toBe("2026-12-24");
    expect(ppg?.score).toBe(3);
    expect(ppg?.won).toBe(true);
    const rad = parsed.find((p) => p.gameSlug === "radiordle");
    expect(rad?.puzzleNumber).toBe(361);
    expect(rad?.puzzleDate).toBe("2026-12-24");
    expect(rad?.score).toBe(3);
    expect(rad?.won).toBe(true);
    const clx = parsed.find((p) => p.gameSlug === "celtix");
    expect(clx?.puzzleNumber).toBe(929);
    expect(clx?.puzzleDate).toBe("2026-12-24");
    expect(clx?.score).toBe(12);
    expect(clx?.won).toBe(true);
    const slm = parsed.find((p) => p.gameSlug === "dailysalami");
    expect(slm?.puzzleDate).toBe("2026-12-24");
    expect(slm?.score).toBe(3);
    expect(slm?.won).toBe(true);
    const dsh = parsed.find((p) => p.gameSlug === "dialedshape");
    expect(dsh?.score).toBe(42.5);
    expect(dsh?.won).toBe(true);
    const lwn = parsed.find((p) => p.gameSlug === "lawndle");
    expect(lwn?.puzzleNumber).toBe(143);
    expect(lwn?.puzzleDate).toBe("2026-12-24");
    expect(lwn?.score).toBe(18);
    expect(lwn?.won).toBe(true);
    const mwk = parsed.find((p) => p.gameSlug === "mowkoban");
    expect(mwk?.puzzleDate).toBe("2026-12-24");
    expect(mwk?.score).toBe(4);
    expect(mwk?.won).toBe(true);
    const crm = parsed.find((p) => p.gameSlug === "carom");
    expect(crm?.puzzleNumber).toBe(327);
    expect(crm?.puzzleDate).toBe("2026-12-24");
    expect(crm?.score).toBe(12);
    expect(crm?.won).toBe(true);
    const ncr = parsed.find((p) => p.gameSlug === "numbercrunch");
    expect(ncr?.puzzleNumber).toBe(338);
    expect(ncr?.puzzleDate).toBe("2026-12-24");
    expect(ncr?.score).toBe(14);
    expect(ncr?.won).toBe(true);
    const lck = parsed.find((p) => p.gameSlug === "luckle");
    expect(lck?.puzzleDate).toBe("2026-12-24");
    expect(lck?.score).toBe(42);
    expect(lck?.won).toBe(true);
    const ptg = parsed.find((p) => p.gameSlug === "petguessr");
    expect(ptg?.puzzleNumber).toBe(164);
    expect(ptg?.puzzleDate).toBe("2026-12-24");
    expect(ptg?.score).toBe(8);
    expect(ptg?.won).toBe(true);
    const cnb = parsed.find((p) => p.gameSlug === "chrononba");
    expect(cnb?.puzzleNumber).toBe(1565);
    expect(cnb?.puzzleDate).toBe("2026-12-24");
    expect(cnb?.score).toBe(2);
    expect(cnb?.won).toBe(true);
    const cnf = parsed.find((p) => p.gameSlug === "chrononfl");
    expect(cnf?.puzzleNumber).toBe(1565);
    expect(cnf?.puzzleDate).toBe("2026-12-24");
    expect(cnf?.score).toBe(1);
    expect(cnf?.won).toBe(true);
    const fsp = parsed.find((p) => p.gameSlug === "factlesports");
    expect(fsp?.puzzleDate).toBe("2026-12-24");
    expect(fsp?.score).toBe(2);
    expect(fsp?.won).toBe(true);
    const icg = parsed.find((p) => p.gameSlug === "icalledgame");
    expect(icg?.puzzleNumber).toBe(1096);
    expect(icg?.puzzleDate).toBe("2026-12-24");
    expect(icg?.score).toBe(750);
    expect(icg?.won).toBe(true);
    const ssp = parsed.find((p) => p.gameSlug === "strandssports");
    expect(ssp?.puzzleNumber).toBe(65);
    expect(ssp?.puzzleDate).toBe("2026-12-24");
    expect(ssp?.score).toBe(1);
    expect(ssp?.won).toBe(true);
    const tmm = parsed.find((p) => p.gameSlug === "timemachine");
    expect(tmm?.puzzleDate).toBe("2026-12-24");
    expect(tmm?.score).toBe(3);
    expect(tmm?.won).toBe(true);
    const dff = parsed.find((p) => p.gameSlug === "dailyfactorfiction");
    expect(dff?.puzzleDate).toBe("2026-12-24");
    expect(dff?.score).toBe(1);
    expect(dff?.won).toBe(true);
    const fac = parsed.find((p) => p.gameSlug === "factle");
    expect(fac?.puzzleDate).toBe("2026-12-24");
    expect(fac?.score).toBe(2);
    expect(fac?.won).toBe(true);
    const pcl = parsed.find((p) => p.gameSlug === "popcultured");
    expect(pcl?.puzzleNumber).toBe(1680);
    expect(pcl?.puzzleDate).toBe("2026-12-24");
    expect(pcl?.score).toBe(3);
    expect(pcl?.won).toBe(true);
    const qzl = parsed.find((p) => p.gameSlug === "quizl");
    expect(qzl?.puzzleNumber).toBe(1745);
    expect(qzl?.puzzleDate).toBe("2026-12-24");
    expect(qzl?.score).toBe(4);
    expect(qzl?.won).toBe(true);
    const thl = parsed.find((p) => p.gameSlug === "thruline");
    expect(thl?.puzzleDate).toBe("2026-12-24");
    expect(thl?.score).toBe(3);
    expect(thl?.won).toBe(true);
    const t5t = parsed.find((p) => p.gameSlug === "top5trivia");
    expect(t5t?.puzzleNumber).toBe(1035);
    expect(t5t?.puzzleDate).toBe("2026-12-25");
    expect(t5t?.score).toBe(5);
    expect(t5t?.won).toBe(true);
    const ccn = parsed.find((p) => p.gameSlug === "craftconnections");
    expect(ccn?.puzzleNumber).toBe(414);
    expect(ccn?.puzzleDate).toBe("2026-12-24");
    expect(ccn?.score).toBe(1);
    expect(ccn?.won).toBe(true);
    const gtg = parsed.find((p) => p.gameSlug === "guessthegame");
    expect(gtg?.puzzleNumber).toBe(1685);
    expect(gtg?.puzzleDate).toBe("2026-12-24");
    expect(gtg?.score).toBe(3);
    expect(gtg?.won).toBe(true);
    const jng = parsed.find((p) => p.gameSlug === "jingle");
    expect(jng?.puzzleNumber).toBe(951);
    expect(jng?.puzzleDate).toBe("2026-12-24");
    expect(jng?.score).toBe(4500);
    expect(jng?.won).toBe(true);
    const mrd = parsed.find((p) => p.gameSlug === "marathondle");
    expect(mrd?.puzzleDate).toBe("2026-12-24");
    expect(mrd?.score).toBe(3);
    expect(mrd?.won).toBe(true);
    const ptc = parsed.find((p) => p.gameSlug === "patchdle");
    expect(ptc?.puzzleNumber).toBe(199);
    expect(ptc?.puzzleDate).toBe("2026-12-24");
    expect(ptc?.score).toBe(3);
    expect(ptc?.won).toBe(true);
    const pkd = parsed.find((p) => p.gameSlug === "pikadoku");
    expect(pkd?.puzzleDate).toBe("2026-12-24");
    expect(pkd?.score).toBe(9);
    expect(pkd?.won).toBe(true);
    const pkg = parsed.find((p) => p.gameSlug === "pokegrid");
    expect(pkg?.puzzleNumber).toBe(1117);
    expect(pkg?.puzzleDate).toBe("2026-12-24");
    expect(pkg?.score).toBe(9);
    expect(pkg?.won).toBe(true);
    const pfd = parsed.find((p) => p.gameSlug === "pufferdle");
    expect(pfd?.puzzleNumber).toBe(1228);
    expect(pfd?.puzzleDate).toBe("2026-12-24");
    expect(pfd?.score).toBe(3);
    expect(pfd?.won).toBe(true);
    const ryd = parsed.find((p) => p.gameSlug === "royaledle");
    expect(ryd?.score).toBe(3);
    expect(ryd?.won).toBe(true);
    const ssd = parsed.find((p) => p.gameSlug === "silksongdle");
    expect(ssd?.score).toBe(3);
    expect(ssd?.won).toBe(true);
    const spd = parsed.find((p) => p.gameSlug === "spiredle");
    expect(spd?.puzzleDate).toBe("2026-12-24");
    expect(spd?.score).toBe(3);
    expect(spd?.won).toBe(true);
    const sqd = parsed.find((p) => p.gameSlug === "squirdle");
    expect(sqd?.puzzleNumber).toBe(1808);
    expect(sqd?.puzzleDate).toBe("2026-12-24");
    expect(sqd?.score).toBe(3);
    expect(sqd?.won).toBe(true);
    const stm = parsed.find((p) => p.gameSlug === "steamdle");
    expect(stm?.puzzleDate).toBe("2026-12-24");
    expect(stm?.score).toBe(3);
    expect(stm?.won).toBe(true);
    const sfd = parsed.find((p) => p.gameSlug === "streetfighterdle");
    expect(sfd?.puzzleDate).toBe("2026-12-24");
    expect(sfd?.score).toBe(3);
    expect(sfd?.won).toBe(true);
    const wkd = parsed.find((p) => p.gameSlug === "weakdle");
    expect(wkd?.puzzleDate).toBe("2026-12-24");
    expect(wkd?.score).toBe(3);
    expect(wkd?.won).toBe(true);
    const zmo = parsed.find((p) => p.gameSlug === "zoomout");
    expect(zmo?.puzzleDate).toBe("2026-12-24");
    expect(zmo?.score).toBe(3);
    expect(zmo?.won).toBe(true);
    const ait = parsed.find((p) => p.gameSlug === "aitaguesser");
    expect(ait?.puzzleNumber).toBe(432);
    expect(ait?.puzzleDate).toBe("2026-12-24");
    expect(ait?.score).toBe(2);
    expect(ait?.won).toBe(true);
    const arg = parsed.find((p) => p.gameSlug === "archiguessr");
    expect(arg?.puzzleNumber).toBe(1637);
    expect(arg?.puzzleDate).toBe("2026-12-24");
    expect(arg?.score).toBe(3);
    expect(arg?.won).toBe(true);
    const cst = parsed.find((p) => p.gameSlug === "coastle");
    expect(cst?.puzzleNumber).toBe(1375);
    expect(cst?.puzzleDate).toBe("2026-12-24");
    expect(cst?.score).toBe(3);
    expect(cst?.won).toBe(true);
    const fcd = parsed.find((p) => p.gameSlug === "facedle");
    expect(fcd?.puzzleNumber).toBe(1690);
    expect(fcd?.puzzleDate).toBe("2026-12-24");
    expect(fcd?.score).toBe(3);
    expect(fcd?.won).toBe(true);
    const gtb = parsed.find((p) => p.gameSlug === "guessthebook");
    expect(gtb?.puzzleNumber).toBe(1250);
    expect(gtb?.puzzleDate).toBe("2026-12-24");
    expect(gtb?.score).toBe(3);
    expect(gtb?.won).toBe(true);
    const gtl = parsed.find((p) => p.gameSlug === "guessthelogo");
    expect(gtl?.puzzleNumber).toBe(829);
    expect(gtl?.puzzleDate).toBe("2026-12-24");
    expect(gtl?.score).toBe(3);
    expect(gtl?.won).toBe(true);
    const mrm = parsed.find((p) => p.gameSlug === "mirrormirror");
    expect(mrm?.puzzleNumber).toBe(75);
    expect(mrm?.puzzleDate).toBe("2026-12-24");
    expect(mrm?.score).toBe(94.2);
    expect(mrm?.won).toBe(true);
    const mrs = parsed.find((p) => p.gameSlug === "morsle");
    expect(mrs?.puzzleDate).toBe("2026-12-24");
    expect(mrs?.score).toBe(3);
    expect(mrs?.won).toBe(true);
    const pmd = parsed.find((p) => p.gameSlug === "poemdle");
    expect(pmd?.puzzleNumber).toBe(358);
    expect(pmd?.puzzleDate).toBe("2026-12-24");
    expect(pmd?.score).toBe(3);
    expect(pmd?.won).toBe(true);
  });

  it("computes today's puzzle number from epochDate and falls back to 0 when unset", () => {
    expect(getPuzzleNumberForDate(getGame("wordle")?.epochDate, "2024-11-15")).toBe(1245);
    expect(getPuzzleNumberForDate(getGame("connections")?.epochDate, "2024-11-15")).toBe(523);
    expect(getPuzzleNumberForDate(getGame("strands")?.epochDate, "2024-03-04")).toBe(1);
    expect(getPuzzleNumberForDate(getGame("pips")?.epochDate, "2026-11-18")).toBe(458);
    expect(getPuzzleNumberForDate(getGame("krillion")?.epochDate, "2026-07-16")).toBe(1);
    expect(getPuzzleNumberForDate(getGame("fermi")?.epochDate, "2026-11-18")).toBe(115);
    expect(getPuzzleNumberForDate(getGame("waffle")?.epochDate, "2026-11-18")).toBe(1762);
    expect(getPuzzleNumberForDate(getGame("waffle")?.epochDate, "2026-12-24")).toBe(1798);
    expect(getPuzzleNumberForDate(getGame("quordle")?.epochDate, "2026-11-18")).toBe(1759);
    expect(getPuzzleNumberForDate(getGame("contexto")?.epochDate, "2026-11-18")).toBe(1523);
    expect(getPuzzleNumberForDate(getGame("octordle")?.epochDate, "2026-11-18")).toBe(1759);
    expect(getPuzzleNumberForDate(getGame("worldle")?.epochDate, "2026-11-18")).toBe(1762);
    expect(getPuzzleNumberForDate(getGame("travle")?.epochDate, "2026-11-18")).toBe(1435);
    expect(getPuzzleNumberForDate(getGame("travle")?.epochDate, "2026-12-18")).toBe(1465);
    expect(getPuzzleNumberForDate(getGame("timeguessr")?.epochDate, "2026-11-18")).toBe(1267);
    expect(getPuzzleNumberForDate(getGame("framed")?.epochDate, "2026-11-18")).toBe(1714);
    expect(getPuzzleNumberForDate(getGame("bandle")?.epochDate, "2026-11-18")).toBe(1553);
    expect(getPuzzleNumberForDate(getGame("costcodle")?.epochDate, "2026-11-18")).toBe(1156);
    expect(getPuzzleNumberForDate(getGame("nerdle")?.epochDate, "2026-11-18")).toBe(1764);
    expect(getPuzzleNumberForDate(getGame("queens")?.epochDate, "2026-11-18")).toBe(932);
    expect(getPuzzleNumberForDate(getGame("pinpoint")?.epochDate, "2026-11-18")).toBe(932);
    expect(getPuzzleNumberForDate(getGame("tango")?.epochDate, "2026-11-18")).toBe(772);
    expect(getPuzzleNumberForDate(getGame("crossclimb")?.epochDate, "2026-11-18")).toBe(932);
    expect(getPuzzleNumberForDate(getGame("catfishing")?.epochDate, "2026-11-18")).toBe(878);
    expect(getPuzzleNumberForDate(getGame("tradle")?.epochDate, "2026-11-18")).toBe(1718);
    expect(getPuzzleNumberForDate(getGame("squaredle")?.epochDate, "2026-11-18")).toBe(1748);
    expect(getPuzzleNumberForDate(getGame("dailydozen")?.epochDate, "2026-11-18")).toBe(1214);
    expect(getPuzzleNumberForDate(getGame("moviegrid")?.epochDate, "2026-11-18")).toBe(1227);
    expect(getPuzzleNumberForDate(getGame("cine2nerdle")?.epochDate, "2026-11-18")).toBe(1477);
    expect(getPuzzleNumberForDate(getGame("spellcheck")?.epochDate, "2026-11-18")).toBe(1358);
    expect(getPuzzleNumberForDate(getGame("puckdoku")?.epochDate, "2026-11-18")).toBe(1235);
    expect(getPuzzleNumberForDate(getGame("foodguessr")?.epochDate, "2026-11-18")).toBe(1205);
    expect(getPuzzleNumberForDate(getGame("scrandle")?.epochDate, "2026-11-18")).toBe(686);
    expect(getPuzzleNumberForDate(getGame("moreless")?.epochDate, "2026-11-18")).toBe(447);
    expect(getPuzzleNumberForDate(getGame("thrice")?.epochDate, "2026-11-18")).toBe(1297);
    expect(getPuzzleNumberForDate(getGame("juxtastat")?.epochDate, "2026-11-18")).toBe(1173);
    expect(getPuzzleNumberForDate(getGame("angle")?.epochDate, "2026-11-18")).toBe(1611);
    expect(getPuzzleNumberForDate(getGame("cutle")?.epochDate, "2026-11-18")).toBe(360);
    expect(getPuzzleNumberForDate(getGame("kindahardgolf")?.epochDate, "2026-11-18")).toBe(595);
    expect(getPuzzleNumberForDate(getGame("halfsies")?.epochDate, "2026-11-18")).toBe(58);
    expect(getPuzzleNumberForDate(getGame("stackdle")?.epochDate, "2026-11-18")).toBe(79);
    expect(getPuzzleNumberForDate(getGame("flipsies")?.epochDate, "2026-11-18")).toBe(53);
    expect(getPuzzleNumberForDate(getGame("amountle")?.epochDate, "2026-11-18")).toBe(322);
    expect(getPuzzleNumberForDate(getGame("powerscadle")?.epochDate, "2026-11-18")).toBe(686);
    expect(getPuzzleNumberForDate(getGame("sizeitup")?.epochDate, "2026-11-18")).toBe(101);
    expect(getPuzzleNumberForDate(getGame("fridgle")?.epochDate, "2026-11-18")).toBe(96);
    expect(getPuzzleNumberForDate(getGame("songless")?.epochDate, "2026-11-18")).toBe(447);
    expect(getPuzzleNumberForDate(getGame("21dle")?.epochDate, "2026-12-18")).toBe(5);
    expect(getPuzzleNumberForDate(getGame("21dle")?.epochDate, "2026-12-14")).toBe(1);
    expect(getPuzzleNumberForDate(undefined, "2026-11-18")).toBe(0);
    expect(getPuzzleNumberForDate("2026-07-15", "2020-01-01")).toBe(0);

    expect(isGameAvailableOnDate(getGame("krillion")?.epochDate, "2026-07-15")).toBe(false);
    expect(isGameAvailableOnDate(getGame("krillion")?.epochDate, "2026-07-16")).toBe(true);
    expect(isGameAvailableOnDate(getGame("fermi")?.epochDate, "2026-07-26")).toBe(false);
    expect(isGameAvailableOnDate(getGame("fermi")?.epochDate, "2026-07-27")).toBe(true);
    expect(isGameAvailableOnDate(getGame("21dle")?.epochDate, "2026-12-13")).toBe(false);
    expect(isGameAvailableOnDate(getGame("21dle")?.epochDate, "2026-12-14")).toBe(true);
    expect(isGameAvailableOnDate(undefined, "2020-01-01")).toBe(true);
  });

  it("roundtrips every game fixture through pure-ASCII FEN-style notation", () => {
    for (const fixture of SAMPLE_FIXTURES) {
      const parsed = parseShareText(fixture.text);
      expect(parsed).not.toBeNull();
      expect(parsed!.notation).toMatch(/^[\x21-\x7E]+$/);
      expect(parsed!.notationVersion).toBe(1);

      const decoded = decodeScoreNotation(
        parsed!.gameSlug,
        parsed!.notation,
        parsed!.notationVersion,
      );
      expect(decoded).not.toBeNull();
      expect(decoded!.summaryLabel).toBe(parsed!.summaryLabel);
      expect(decoded!.grid).toEqual(parsed!.grid);
    }

    const strands = parseShareText(SAMPLE_FIXTURES.find((f) => f.slug === "strands")!.text);
    expect(strands?.puzzleTitle).toBe("Mark my words");
  });

  it("merges partial Pips tier submissions cleanly in canonical order", () => {
    const easy = parseShareText("Pips #458 Easy 🟢 0:15 🍪")!;
    const hard = parseShareText("Pips #458 Hard 🔴 0:54")!;
    const merged = mergeScoreNotation("pips", easy.notation, hard.notation);
    expect(merged).toEqual({
      notation: "E15c/H54",
      score: 69,
      maxScore: 1800,
      won: true,
    });
    const decoded = decodeScoreNotation("pips", merged!.notation);
    expect(decoded?.summaryLabel).toBe("1:09 (2/3)");
    expect(decoded?.grid).toEqual(["🟢 Easy 0:15 🍪", "🔴 Hard 0:54"]);
  });

  it("rejects malformed, unsafe, or unknown-version notations", () => {
    expect(decodeScoreNotation("wordle", "<script>alert(1)</script>")).toBeNull();
    expect(decodeScoreNotation("wordle", "3:BYYBB/GGGGG", 2)).toBeNull();
    expect(decodeScoreNotation("connections", "YYYY/ZZZZ")).toBeNull();
    expect(decodeScoreNotation("strands", "BBYB\n<img/>")).toBeNull();
    expect(decodeScoreNotation("mini", "45")).toBeNull();
    expect(decodeScoreNotation("pips", "X12")).toBeNull();
    expect(decodeScoreNotation("fermi", "6.49:01d3.00;DROP TABLE")).toBeNull();
  });

  it("reconstructs authentic game-native share text that re-parses cleanly", () => {
    for (const fixture of SAMPLE_FIXTURES) {
      const parsed = parseShareText(fixture.text)!;
      const nativeText = formatNativeShareText(parsed);
      const reparsed = parseShareText(nativeText);
      expect(reparsed).not.toBeNull();
      expect(reparsed!.gameSlug).toBe(parsed.gameSlug);
      expect(reparsed!.puzzleNumber).toBe(parsed.puzzleNumber);
      expect(reparsed!.score).toBe(parsed.score);
      expect(reparsed!.notation).toBe(parsed.notation);
      expect(reparsed!.puzzleTitle).toBe(parsed.puzzleTitle);
    }
  });

  it("splits and parses multiple shares pasted back-to-back without newlines", () => {
    const glued = [
      "Krillion #126 🦐",
      "300Wordle 1,978 4/6",
      "",
      "⬛🟨⬛⬛⬛",
      "⬛⬛⬛🟨⬛",
      "⬛🟨⬛🟩⬛",
      "🟩🟩🟩🟩🟩Connections",
      "Puzzle #1256",
      "🟦🟦🟦🟦",
      "🟩🟨🟪🟩",
      "🟪🟩🟪🟩",
      "🟨🟪🟨🟩",
      "🟩🟨🟨🟨",
      "",
      "🐟🦑🐟🦑🦑⬛🦑",
    ].join("\n");

    const parsed = parseMultipleShareTexts(glued);
    expect(parsed).toHaveLength(3);

    const krillion = parsed.find((p) => p.gameSlug === "krillion");
    const wordle = parsed.find((p) => p.gameSlug === "wordle");
    const connections = parsed.find((p) => p.gameSlug === "connections");

    expect(krillion?.score).toBe(300);
    expect(krillion?.summaryLabel).toBe("300 pts");
    expect(krillion?.grid).toEqual(["🐟🦑🐟🦑🦑⬛🦑"]);
    expect(krillion?.notation).toBe("p300/700:FQFQQKQ");
    expect(wordle?.puzzleNumber).toBe(1978);
    expect(wordle?.score).toBe(4);
    expect(connections?.puzzleNumber).toBe(1256);
    expect(connections?.won).toBe(false);
  });

  it("splits back-to-back Daily Orbs shares for different dates", () => {
    const pasted = `DailyOrbs November 12 2026
https://dailyorbs.com/2026-11-12?utm_source=share
💜🟣💜🟣💜🟢💙🔵💙💙💚💚💚🟠🧡🧡🟠🏆
DailyOrbs November 18 2026
https://dailyorbs.com/2026-11-18?utm_source=share
🟢💚💚💚🔵💙💙💙💜🟣💜🟣🟣🧡🧡🧡`;

    const parsed = parseMultipleShareTexts(pasted);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]?.puzzleDate).toBe("2026-11-12");
    expect(parsed[0]?.won).toBe(true);
    expect(parsed[0]?.score).toBe(11);
    expect(parsed[1]?.puzzleDate).toBe("2026-11-18");
    expect(parsed[1]?.won).toBe(false);
    expect(parsed[1]?.summaryLabel).toBe("X (5/6)");
  });

  it("computes fixed-UTC unlock countdowns for Krillion, Fermi, Clues by Sam, and TimeGuessr", () => {
    expect(getGame("krillion")?.resetUtcHour).toBe(5);
    expect(getGame("fermi")?.resetUtcHour).toBe(5);
    expect(getGame("cluesbysam")?.resetUtcHour).toBe(5);
    expect(getGame("timeguessr")?.resetUtcHour).toBe(7);
    expect(getGame("wordle")?.resetUtcHour).toBeUndefined();

    // UK user at 01:00 UTC on 2026-12-19: TimeGuessr locked for 6h until 07:00 UTC
    expect(
      getGameUnlockRemainingMs(7, "2026-12-19", Date.UTC(2026, 11, 19, 1, 0, 0)),
    ).toBe(6 * 60 * 60_000);
    expect(
      getGameUnlockRemainingMs(7, "2026-12-19", Date.UTC(2026, 11, 19, 7, 0, 0)),
    ).toBe(0);

    // UK user at 03:12 UTC on 2026-11-19: locked for 1h 48m until 05:00 UTC
    const ukNow = Date.UTC(2026, 10, 19, 3, 12, 0);
    const remainingUk = getGameUnlockRemainingMs(5, "2026-11-19", ukNow);
    expect(remainingUk).toBe(108 * 60_000);
    expect(formatUnlockCountdown(remainingUk)).toBe("1h 48m");

    // US EST user at the same instant (local date is still 2026-11-18): already unlocked
    expect(getGameUnlockRemainingMs(5, "2026-11-18", ukNow)).toBe(0);

    // At or after 05:00 UTC on 2026-11-19: unlocked
    expect(
      getGameUnlockRemainingMs(5, "2026-11-19", Date.UTC(2026, 10, 19, 5, 0, 0)),
    ).toBe(0);

    // Local-midnight games (resetUtcHour undefined) are never UTC-locked
    expect(getGameUnlockRemainingMs(undefined, "2026-11-19", ukNow)).toBe(0);
  });

  it("does not collide with reserved /games sub-route slugs", () => {
    const reserved = new Set(["tag", "developer", "category", "page", "sort"]);
    for (const game of GAMES) {
      expect(reserved.has(game.slug)).toBe(false);
    }
  });

  it("extracts only matched share text and strips unrelated surrounding text", () => {
    const wordle =
      "Wordle 1,245 3/6\n\n⬛🟨⬛⬛⬛\n🟩🟩⬛🟨⬛\n🟩🟩🟩🟩🟩";
    const noisy = `private note before\nsecret@example.com\n\n${wordle}\n\ntrailing secret text\n1234-5678`;
    const extracted = extractShareTextMatches(noisy);

    expect(extracted.parsed).toHaveLength(1);
    expect(extracted.parsed[0]?.gameSlug).toBe("wordle");
    expect(extracted.matchedText).toBe(wordle);
    expect(extracted.matchedText).not.toContain("private note");
    expect(extracted.matchedText).not.toContain("secret@example.com");
    expect(extracted.matchedText).not.toContain("trailing secret");

    const pipsCombined =
      "prefix note\n\nPips #458 Easy 🟢 0:15 🍪\nPips #458 Hard 🔴 0:54 🍪\n\nsensitive footer";
    const pipsResult = extractShareTextMatches(pipsCombined);
    expect(pipsResult.parsed).toHaveLength(1);
    expect(pipsResult.parsed[0]?.gameSlug).toBe("pips");
    expect(pipsResult.matchedText).toContain("Pips #458 Easy");
    expect(pipsResult.matchedText).toContain("Pips #458 Hard");
    expect(pipsResult.matchedText).not.toContain("prefix note");
    expect(pipsResult.matchedText).not.toContain("sensitive footer");

    const empty = extractShareTextMatches("just regular text with no puzzle");
    expect(empty.parsed).toHaveLength(0);
    expect(empty.matchedText).toBe("");
  });

  it("extracts multi-game shares with locale-formatted numbers, decimals, and Krillion boundary safety", () => {
    const combined = [
      "Wordle 2\u202f015 4/6\n\n⬜⬜⬜⬜⬜\n🟧⬜⬜🟦🟧\n🟧🟦⬜⬜🟧\n🟧🟧🟧🟧🟧",
      "Connections\nPuzzle #1.293\n🟨🟨🟨🟨\n🟩🟩🟩🟩\n🟦🟦🟦🟦\n🟪🟪🟪🟪",
      "Krillion #125 400m",
      "TimeGuessr #1 304 42 500/50 000\n1️⃣ 🏆8 500 · 📅 2y · 🌍 1 234,5km",
      "Fermi #115\n01 ↑ 1,25×\n1,25× score",
    ].join("\n\n");

    const extracted = extractShareTextMatches(combined);
    const bySlug = new Map(extracted.parsed.map((p) => [p.gameSlug, p]));

    expect(bySlug.get("wordle")?.puzzleNumber).toBe(2015);
    expect(bySlug.get("wordle")?.notation).toBe("4:WWWWW/OWWUO/OUWWO/OOOOO");
    expect(bySlug.get("connections")?.puzzleNumber).toBe(1293);
    expect(bySlug.get("krillion")?.puzzleNumber).toBe(125);
    expect(bySlug.get("krillion")?.score).toBe(400);
    expect(bySlug.get("timeguessr")?.puzzleNumber).toBe(1304);
    expect(bySlug.get("timeguessr")?.score).toBe(42500);
    expect(bySlug.get("fermi")?.puzzleNumber).toBe(115);
    expect(bySlug.get("fermi")?.score).toBe(1.25);
  });

  it("extracts DOGGLE, DOGGLE Mixed, DOGDLE, and Cramdle without collisions", () => {
    const combined = [
      "DOGDLE #10\nWon in 2\n🟩🟩🟩🟩",
      "Do you know the breed of this dog?\n\nPlay the dog guessing game at: https://doggle.app \n\nDOGGLE #1,486\n🔻\n🐶\n\u25AB\uFE0F\n\u25AB\uFE0F\n\u25AB\uFE0F",
      "Do you know the breed of this dog?\n\nPlay the dog guessing game at: https://doggle.app \n\nDOGGLE #1,486\n2/2\n🐶  🔻\n\u25AB\uFE0F  🐶\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F",
      "Cramdle #81 📦\n\u23F1\uFE0F 54.64 m²\n🔮 42.10 m²\nhttps://cramdle.com",
    ].join("\n\n");

    const extracted = extractShareTextMatches(combined);
    const bySlug = new Map(extracted.parsed.map((p) => [p.gameSlug, p]));

    expect(bySlug.get("dogdle")?.puzzleNumber).toBe(10);
    expect(bySlug.get("doggle")?.puzzleNumber).toBe(1486);
    expect(bySlug.get("doggle")?.score).toBe(2);
    expect(bySlug.get("dogglemixed")?.puzzleNumber).toBe(1486);
    expect(bySlug.get("dogglemixed")?.score).toBe(2);
    expect(bySlug.get("dogglemixed")?.won).toBe(true);
    expect(bySlug.get("cramdle")?.puzzleNumber).toBe(81);
    expect(bySlug.get("cramdle")?.score).toBe(54.64);
    expect(bySlug.get("cramdle")?.notation).toBe("crd54.64/e42.10");
  });
});
