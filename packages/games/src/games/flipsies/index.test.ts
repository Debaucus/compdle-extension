import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { flipsiesGame } from "./index.js";

describe("flipsiesGame parser", () => {
  it("parses full 5-round share with bonus & rank footer and roundtrips", () => {
    const sample = `flipsies no. 53 · 1050 pts · sticky fingers
🟪 🍳 320 · 2× flip
🟩 🥞 240 · 2× flip
🟨 🍔 150
🟪 🍕 340 · 3× flip
🟥 🍩 missed
🎯 bonus ✅❌✅
#15 of 2,100 today · 🔥 3`;

    const parsed = flipsiesGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("flipsies");
    expect(parsed?.puzzleNumber).toBe(53);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(1050);
    expect(parsed?.maxScore).toBe(2000);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("1,050 pts");
    expect(parsed?.grid).toEqual(["🟪🟩🟨🟪🟥"]);
    expect(parsed?.metadata).toEqual({ points: 1050 });
    expect(parsed?.notation).toBe("f1050:PGYPR");

    const decoded = flipsiesGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "1,050 pts",
      grid: ["🟪🟩🟨🟪🟥"],
      metadata: { points: 1050 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = flipsiesGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses 0 pts losses cleanly", () => {
    const loss = `flipsies no. 53 · 0 pts · butterfingers
🟥 🍳 missed
🟥 🥞 missed
🟥 🍔 missed
🟥 🍕 missed
🟥 🍩 missed`;

    const parsed = flipsiesGame.parse(loss);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(0);
    expect(parsed?.grid).toEqual(["🟥🟥🟥🟥🟥"]);
    expect(parsed?.notation).toBe("f0:RRRRR");
  });

  it("rejects unrelated text and malformed notations", () => {
    expect(
      flipsiesGame.parse("We did flipsies on the trampoline."),
    ).toBeNull();
    expect(flipsiesGame.decodeNotation("f9000:PPPPP")).toBeNull();
    expect(flipsiesGame.decodeNotation("f1050:PGYPR", 2)).toBeNull();
  });
});
