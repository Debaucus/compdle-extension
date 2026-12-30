import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { halfsiesGame } from "./index.js";

describe("halfsiesGame parser", () => {
  it("parses full 5-round share with rank/streak/bonus thirds footer and roundtrips", () => {
    const sample = `halfsies no. 58 · 2.4% off · razor
🟩 🍎 49.8 / 50.2
🟨 🍌 47.5 / 52.5
🟩 🍕 50.3 / 49.7
🟧 🍰 45.2 / 54.8
🟩 🍩 49.9 / 50.1
#12 of 4,321 today · 🔥 4
✂️ bonus thirds: avg 3.1% off`;

    const parsed = halfsiesGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("halfsies");
    expect(parsed?.puzzleNumber).toBe(58);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(2.4);
    expect(parsed?.maxScore).toBe(50);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("2.4% off");
    expect(parsed?.grid).toEqual(["🟩🟨🟩🟧🟩"]);
    expect(parsed?.metadata).toEqual({ avgOff: 2.4 });
    expect(parsed?.notation).toBe("h2.4:GYGOG");

    const decoded = halfsiesGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "2.4% off",
      grid: ["🟩🟨🟩🟧🟩"],
      metadata: { avgOff: 2.4 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = halfsiesGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("handles time’s up rounds and 50.0% losses", () => {
    const timedLoss = `halfsies no. 58 · 50.0% off · lopsided
🟥 🍎 time’s up
🟥 🍌 time’s up
🟥 🍕 time’s up
🟥 🍰 time’s up
🟥 🍩 time’s up`;

    const parsed = halfsiesGame.parse(timedLoss);
    expect(parsed?.score).toBe(50);
    expect(parsed?.won).toBe(false);
    expect(parsed?.notation).toBe("h50.0:RRRRR");
  });

  it("rejects standalone bonus thirds, unrelated prose, and malformed notations", () => {
    expect(
      halfsiesGame.parse(
        `halfsies bonus thirds · Nov 18\n🟩 🍎 33.1 / 33.4 / 33.5\navg 1.2% off`,
      ),
    ).toBeNull();
    expect(halfsiesGame.parse("We went halfsies on the bill.")).toBeNull();
    expect(halfsiesGame.decodeNotation("h55.0:RRRRR")).toBeNull();
    expect(halfsiesGame.decodeNotation("h2.4:GYGOG", 2)).toBeNull();
  });
});
