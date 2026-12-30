import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { scrandleGame } from "./index.js";

describe("scrandleGame parser", () => {
  it("parses live single-line Scrandle share and roundtrips notation & nativeShare", () => {
    const sample =
      "🟩🟥🟩🟩🟩🟩🟩🟩🟩🟩 9/10 | 2026-11-18 | https://scrandle.com";

    const parsed = scrandleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("scrandle");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleNumber).toBe(686);
    expect(parsed?.score).toBe(9);
    expect(parsed?.maxScore).toBe(10);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("9/10");
    expect(parsed?.grid).toEqual(["🟩🟥🟩🟩🟩🟩🟩🟩🟩🟩"]);
    expect(parsed?.metadata).toEqual({ correct: 9 });
    expect(parsed?.notation).toBe("c9/10:GRGGGGGGGG");

    const decoded = scrandleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "9/10",
      grid: ["🟩🟥🟩🟩🟩🟩🟩🟩🟩🟩"],
      metadata: { correct: 9 },
    });

    const native = formatNativeShareText(parsed!);
    expect(native).toBe(sample);
    const reparsed = scrandleGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses multi-line variant and 0/10 losses", () => {
    const multiline = `Scrandle 18/11/2026
8/10 | 🟩🟩🟩🟩🟩🟩🟩🟩🟥🟥
https://scrandle.com`;
    const p1 = scrandleGame.parse(multiline);
    expect(p1?.puzzleDate).toBe("2026-11-18");
    expect(p1?.score).toBe(8);
    expect(p1?.won).toBe(true);

    const loss = "🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 0/10 | 2026-11-18 | https://scrandle.com";
    const p2 = scrandleGame.parse(loss);
    expect(p2?.score).toBe(0);
    expect(p2?.won).toBe(false);
    expect(p2?.notation).toBe("c0/10:RRRRRRRRRR");
  });

  it("rejects Practice, Super Scrandle, mismatched counts, and malformed notations", () => {
    expect(
      scrandleGame.parse(
        "🟩🟥🟩🟩🟩🟩🟩🟩🟩🟩 9/10 | Practice | https://scrandle.com",
      ),
    ).toBeNull();
    expect(
      scrandleGame.parse(
        "12,450 | Super Scrandle | 2026-11-18 | https://scrandle.com",
      ),
    ).toBeNull();
    expect(
      scrandleGame.parse(
        "🟩🟥🟩🟩🟩🟩🟩🟩🟩🟩 8/10 | 2026-11-18 | https://scrandle.com",
      ),
    ).toBeNull();
    expect(scrandleGame.decodeNotation("c10/10:GRGGGGGGGG")).toBeNull();
    expect(scrandleGame.decodeNotation("c9/10:GRGGGGGGGG", 2)).toBeNull();
  });
});
