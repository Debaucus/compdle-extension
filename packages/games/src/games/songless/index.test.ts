import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { songlessGame } from "./index.js";

describe("songlessGame parser", () => {
  it("parses single-category win and roundtrips notation & nativeShare", () => {
    const sample = `I found the Top Hits song in 2 seconds 😎 [Songless #447]

⬜🟥🟩⬛⬛

Play Today's Game: https://less.gg/songless`;

    const parsed = songlessGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("songless");
    expect(parsed?.puzzleNumber).toBe(447);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleTitle).toBe("Top Hits");
    expect(parsed?.score).toBe(3);
    expect(parsed?.maxScore).toBe(5);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/5");
    expect(parsed?.grid).toEqual(["⬜🟥🟩⬛⬛"]);
    expect(parsed?.metadata).toEqual({ guesses: 3 });
    expect(parsed?.notation).toBe("sl3/5:WRGBB");

    const decoded = songlessGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "3/5",
      grid: ["⬜🟥🟩⬛⬛"],
      metadata: { guesses: 3 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = songlessGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
    expect(reparsed?.puzzleTitle).toBe("Top Hits");
  });

  it("parses single-category loss and multi-category daily share", () => {
    const fail = `I couldn't find the Top Hits song 💀 [Songless #472]

🟥🟥🟥🟥🟥

Play Today's Game: https://less.gg/songless`;

    const p1 = songlessGame.parse(fail);
    expect(p1?.puzzleNumber).toBe(472);
    expect(p1?.puzzleDate).toBe("2026-12-13");
    expect(p1?.puzzleTitle).toBe("Top Hits");
    expect(p1?.score).toBe(6);
    expect(p1?.maxScore).toBe(5);
    expect(p1?.won).toBe(false);
    expect(p1?.summaryLabel).toBe("X/5");
    expect(p1?.metadata).toEqual({ guesses: 5 });
    expect(p1?.notation).toBe("slX/5:RRRRR");
    expect(songlessGame.parse(formatNativeShareText(p1!))?.notation).toBe(
      "slX/5:RRRRR",
    );

    const multi = `Songless #447

⬜🟥🟩⬛⬛ [Top Hits]
⬜🟥🟥🟩⬛ [Rock]
🟥🟥🟥🟥🟥 [Hip Hop]

Play Today's Game: https://less.gg/songless`;

    const p2 = songlessGame.parse(multi);
    expect(p2?.puzzleNumber).toBe(447);
    expect(p2?.puzzleDate).toBe("2026-11-18");
    expect(p2?.score).toBe(3);
    expect(p2?.won).toBe(true);
    expect(p2?.grid).toEqual(["⬜🟥🟩⬛⬛", "⬜🟥🟥🟩⬛", "🟥🟥🟥🟥🟥"]);
    expect(p2?.notation).toBe("sl3/5:WRGBB/WRRGB/RRRRR");
    expect(songlessGame.parse(formatNativeShareText(p2!))?.notation).toBe(
      "sl3/5:WRGBB/WRRGB/RRRRR",
    );

    const multiPrioritizeTopHits = `Songless #447

🟩⬛⬛⬛⬛ [Rock]
⬜🟥🟩⬛⬛ [Top Hits]`;
    expect(songlessGame.parse(multiPrioritizeTopHits)?.score).toBe(3);
  });

  it("rejects mismatched win/loss grids, unrelated prose, and malformed notations", () => {
    expect(
      songlessGame.parse(
        `I found the Top Hits song in 2 seconds 😎 [Songless #447]\n\n🟥🟥🟥🟥🟥`,
      ),
    ).toBeNull();
    expect(
      songlessGame.parse(
        `I couldn't find the Top Hits song 💀 [Songless #472]\n\n🟩⬛⬛⬛⬛`,
      ),
    ).toBeNull();
    expect(songlessGame.parse("What a songless afternoon.")).toBeNull();
    expect(songlessGame.decodeNotation("sl6/5:RRRRR")).toBeNull();
    expect(songlessGame.decodeNotation("sl3/5:WRGBB", 2)).toBeNull();
  });
});
