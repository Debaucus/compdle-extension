import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { kindahardgolfGame } from "./index.js";

describe("kindahardgolfGame parser", () => {
  it("parses standard daily #595 share and roundtrips notation & nativeShare", () => {
    const sample = `kindahard.golf #595

📝 14

4.⛳ 4
3.⛳ 3
2.⛳ 2
1.⛳ 1
0.🏌️ 4

https://kindahard.golf`;

    const parsed = kindahardgolfGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("kindahardgolf");
    expect(parsed?.puzzleNumber).toBe(595);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(14);
    expect(parsed?.maxScore).toBe(100);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("14 strokes");
    expect(parsed?.grid).toEqual([
      "4.⛳ 4",
      "3.⛳ 3",
      "2.⛳ 2",
      "1.⛳ 1",
      "0.🏌️ 4",
    ]);
    expect(parsed?.metadata).toEqual({ strokes: 14 });
    expect(parsed?.notation).toBe("s14:4,3,2,1,4");

    const decoded = kindahardgolfGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "14 strokes",
      grid: ["4.⛳ 4", "3.⛳ 3", "2.⛳ 2", "1.⛳ 1", "0.🏌️ 4"],
      metadata: { strokes: 14 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = kindahardgolfGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses infuriating mode and incomplete DNF checkpoints", () => {
    const infuriating = `🔥 kindahard.golf #595 🔥

📝 21

4.⛳ 5
3.⛳ 6
2.⛳ 4
1.⛳ 3
0.🏌️ 3

https://kindahard.golf`;
    const p1 = kindahardgolfGame.parse(infuriating);
    expect(p1?.won).toBe(true);
    expect(p1?.score).toBe(21);
    expect(p1?.metadata).toEqual({ strokes: 21, infuriating: true });
    expect(p1?.notation).toBe("s21!:5,6,4,3,3");

    const nativeInf = formatNativeShareText(p1!);
    expect(nativeInf).toContain("🔥 kindahard.golf #595 🔥");
    expect(kindahardgolfGame.parse(nativeInf)?.notation).toBe("s21!:5,6,4,3,3");

    const dnf = `kindahard.golf #595

📝 18

4.⛳ -
3.⛳ 5
2.⛳ 4
1.⛳ 5
0.🏌️ 4

https://kindahard.golf`;
    const p2 = kindahardgolfGame.parse(dnf);
    expect(p2?.won).toBe(false);
    expect(p2?.summaryLabel).toBe("DNF (18)");
    expect(p2?.notation).toBe("s18:-,5,4,5,4");
  });

  it("rejects Custom Map shares, unrelated text, and malformed notations", () => {
    expect(
      kindahardgolfGame.parse(
        `kindahard.golf - Custom Map\n"Windmill Madness"\n\n📝 10\n\n1.⛳ 5\n0.🏌️ 5`,
      ),
    ).toBeNull();
    expect(
      kindahardgolfGame.parse("That was a kinda hard golf shot."),
    ).toBeNull();
    expect(kindahardgolfGame.decodeNotation("s0:1,2")).toBeNull();
    expect(kindahardgolfGame.decodeNotation("s14:4,3,2,1,4", 2)).toBeNull();
  });
});
