import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { juxtastatGame } from "./index.js";

describe("juxtastatGame parser", () => {
  it("parses standard 4/5 share with Personal Best and roundtrips notation & nativeShare", () => {
    const sample = `Juxtastat 1173 4/5

🟩🟩🟥🟩🟩

🥇 Personal Best!

https://juxtastat.org`;

    const parsed = juxtastatGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("juxtastat");
    expect(parsed?.puzzleNumber).toBe(1173);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(4);
    expect(parsed?.maxScore).toBe(5);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("4/5");
    expect(parsed?.grid).toEqual(["🟩🟩🟥🟩🟩"]);
    expect(parsed?.metadata).toEqual({ correct: 4 });
    expect(parsed?.notation).toBe("j4/5:GGRGG");

    const decoded = juxtastatGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "4/5",
      grid: ["🟩🟩🟥🟩🟩"],
      metadata: { correct: 4 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = juxtastatGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses 0/5 losses and alternate colorblind emojis", () => {
    const loss = `Juxtastat 1173 0/5

🟥🟥🟥🟥🟥
https://s.urbanstats.org/s?c=abc123`;
    const p1 = juxtastatGame.parse(loss);
    expect(p1?.won).toBe(false);
    expect(p1?.score).toBe(0);
    expect(p1?.notation).toBe("j0/5:RRRRR");

    const colorblind = `Juxtastat 1173 3/5

🟦🟧🟦🟦🟧

juxtastat.org`;
    const p2 = juxtastatGame.parse(colorblind);
    expect(p2?.score).toBe(3);
    expect(p2?.grid).toEqual(["🟩🟥🟩🟩🟥"]);
    expect(p2?.notation).toBe("j3/5:GRGGR");
  });

  it("rejects Retrostat, Infinite, Custom Quiz, mismatched grids, and malformed notations", () => {
    expect(
      juxtastatGame.parse(`Retrostat W50 4/5\n\n🟩🟩🟥🟩🟩`),
    ).toBeNull();
    expect(
      juxtastatGame.parse(`Juxtastat Infinite 12/∞\n\n🟩🔟🟥🟩🟩`),
    ).toBeNull();
    expect(
      juxtastatGame.parse(`Custom Quiz 4/5\n\n🟩🟩🟥🟩🟩`),
    ).toBeNull();
    expect(
      juxtastatGame.parse(`Juxtastat 1173 4/5\n\n🟩🟥🟥🟩🟩`),
    ).toBeNull();
    expect(juxtastatGame.decodeNotation("j4/5:GRRRR")).toBeNull();
    expect(juxtastatGame.decodeNotation("j4/5:GGRGG", 2)).toBeNull();
  });
});
