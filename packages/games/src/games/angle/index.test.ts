import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { angleGame } from "./index.js";

describe("angleGame parser", () => {
  it("parses 3/4 win with Round 2 attempts and roundtrips notation & nativeShare", () => {
    const sample = `#Angle #1611 3/4 · made it in 2
⬆️ 🟧🟧🟧⬜⬜
⬇️ 🟧🟧🟧🟧⬜
🎉 🟩🟩🟩🟩🟩
https://www.angle.wtf`;

    const parsed = angleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("angle");
    expect(parsed?.puzzleNumber).toBe(1611);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.maxScore).toBe(4);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/4");
    expect(parsed?.grid).toEqual([
      "⬆️ 🟧🟧🟧⬜⬜",
      "⬇️ 🟧🟧🟧🟧⬜",
      "🎉 🟩🟩🟩🟩🟩",
    ]);
    expect(parsed?.metadata).toEqual({ round2Attempts: 2 });
    expect(parsed?.notation).toBe("a3/4:UOOOWW/DOOOOW/SGGGGG;r2");

    const decoded = angleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "3/4",
      grid: [
        "⬆️ 🟧🟧🟧⬜⬜",
        "⬇️ 🟧🟧🟧🟧⬜",
        "🎉 🟩🟩🟩🟩🟩",
      ],
      metadata: { round2Attempts: 2 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = angleGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses X/4 losses with not made and plain wins without round 2", () => {
    const loss = `#Angle #1611 X/4 · not made
⬆️ 🟧⬜⬜⬜⬜
⬇️ 🟧🟧⬜⬜⬜
⬆️ 🟧🟧🟧⬜⬜
⬇️ 🟧🟧🟧🟧⬜
https://www.angle.wtf`;
    const p1 = angleGame.parse(loss);
    expect(p1?.won).toBe(false);
    expect(p1?.score).toBe(5);
    expect(p1?.summaryLabel).toBe("X/4");
    expect(p1?.metadata).toEqual({ round2Failed: true });
    expect(p1?.notation).toBe("aX/4:UOWWWW/DOOWWW/UOOOWW/DOOOOW;rx");

    const plain = `#Angle #1611 2/4
⬆️ 🟧🟧🟧🟧⬜
🎉 🟩🟩🟩🟩🟩`;
    const p2 = angleGame.parse(plain);
    expect(p2?.score).toBe(2);
    expect(p2?.metadata).toEqual({});
    expect(p2?.notation).toBe("a2/4:UOOOOW/SGGGGG");
  });

  it("rejects mismatched row counts, unrelated text, and malformed notations", () => {
    expect(
      angleGame.parse(`#Angle #1611 3/4\n⬆️ 🟧🟧🟧⬜⬜\n🎉 🟩🟩🟩🟩🟩`),
    ).toBeNull();
    expect(
      angleGame.parse("What angle did you shoot that from?"),
    ).toBeNull();
    expect(angleGame.decodeNotation("a3/4:UOOOWW/SGGGGG")).toBeNull();
    expect(
      angleGame.decodeNotation("a2/4:UOOOWW/SGGGGG", 2),
    ).toBeNull();
  });
});
