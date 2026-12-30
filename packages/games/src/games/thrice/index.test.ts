import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { thriceGame } from "./index.js";

describe("thriceGame parser", () => {
  it("parses Round 1-5 format and roundtrips notation & nativeShare", () => {
    const sample = `Thrice Nov 18, 2026
Score: 11/15

Round 1: 3
Round 2: 2
Round 3: 3
Round 4: ❌
Round 5: 3

https://thrice.geekswhodrink.com`;

    const parsed = thriceGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("thrice");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleNumber).toBe(1297);
    expect(parsed?.score).toBe(11);
    expect(parsed?.maxScore).toBe(15);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("11/15");
    expect(parsed?.grid).toEqual(["🟩🟨🟩🟥🟩"]);
    expect(parsed?.metadata).toEqual({ points: 11 });
    expect(parsed?.notation).toBe("p11/15:GYGRG");

    const decoded = thriceGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "11/15",
      grid: ["🟩🟨🟩🟥🟩"],
      metadata: { points: 11 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = thriceGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses 5-emoji rows, keycap digits, day-of-year headers, and 0/15 losses", () => {
    const keycap = `Thrice 322/365
Score: 9/15

3️⃣2️⃣1️⃣❌3️⃣

thrice.geekswhodrink.com`;
    const p1 = thriceGame.parse(keycap, { fallbackDate: "2026-11-18" });
    expect(p1?.puzzleDate).toBe("2026-11-18");
    expect(p1?.score).toBe(9);
    expect(p1?.grid).toEqual(["🟩🟨🟧🟥🟩"]);
    expect(p1?.notation).toBe("p9/15:GYORG");

    const numbered = `Thrice #1297
Score: 12/15

🟩🟨🟥🟩🟩`;
    const p2 = thriceGame.parse(numbered);
    expect(p2?.puzzleDate).toBe("2026-11-18");
    expect(p2?.score).toBe(12);

    const loss = `Thrice Nov 18, 2026
Score: 0/15

🟥🟥🟥🟥🟥`;
    const p3 = thriceGame.parse(loss);
    expect(p3?.score).toBe(0);
    expect(p3?.won).toBe(false);
    expect(p3?.notation).toBe("p0/15:RRRRR");
  });

  it("rejects unrelated prose and malformed notations", () => {
    expect(
      thriceGame.parse("I knocked thrice on the door before leaving."),
    ).toBeNull();
    expect(thriceGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(thriceGame.decodeNotation("p16/15:GGGGG")).toBeNull();
    expect(thriceGame.decodeNotation("p12/15:GYRGG", 2)).toBeNull();
  });
});
