import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { stackdleGame } from "./index.js";

describe("stackdleGame parser", () => {
  it("parses win with goal and stretch cleared, puzzleTitle, and roundtrips", () => {
    const sample = `Stack five #79 · 2026-11-18 — The Lighthouse
48.2 cm · 5/5 standing
✓ 40.0 cm goal cleared · ★ 45.0 cm stretch cleared
Can you beat my 48.2 cm?
Your turn: https://stackdle.dev/r/abc123`;

    const parsed = stackdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("stackdle");
    expect(parsed?.puzzleNumber).toBe(79);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleTitle).toBe("The Lighthouse");
    expect(parsed?.score).toBe(48.2);
    expect(parsed?.maxScore).toBe(200);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("48.2 cm");
    expect(parsed?.grid).toEqual([
      "48.2 cm · 5/5 standing",
      "✓ 40.0 cm goal cleared · ★ stretch cleared",
    ]);
    expect(parsed?.metadata).toEqual({
      heightCm: 48.2,
      standing: 5,
      totalPieces: 5,
      goalCm: 40,
      stretchCleared: true,
    });
    expect(parsed?.notation).toBe("k48.2w:5/5;g40.0;s");

    const decoded = stackdleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "48.2 cm",
      grid: [
        "48.2 cm · 5/5 standing",
        "✓ 40.0 cm goal cleared · ★ stretch cleared",
      ],
      metadata: {
        heightCm: 48.2,
        standing: 5,
        totalPieces: 5,
        goalCm: 40,
        stretchCleared: true,
      },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = stackdleGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
    expect(reparsed?.puzzleTitle).toBe("The Lighthouse");
  });

  it("parses failed daily stack attempts", () => {
    const loss = `Stack five #79 · 2026-11-18 — The Lighthouse
34.5 cm · 4/5 standing
Goal: 40.0 cm · 5.5 cm to go with every piece standing
Can you reach the 40.0 cm goal?
Your turn: https://stackdle.dev`;

    const parsed = stackdleGame.parse(loss);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(34.5);
    expect(parsed?.summaryLabel).toBe("X (34.5 cm)");
    expect(parsed?.notation).toBe("k34.5x:4/5;g40.0");
  });

  it("rejects practice shares, unrelated text, and malformed notations", () => {
    expect(
      stackdleGame.parse(
        `Stack five · practice — Warmup\n42.0 cm · 5/5 standing\n✓ 40.0 cm goal cleared`,
      ),
    ).toBeNull();
    expect(stackdleGame.parse("Stack five boxes in the garage.")).toBeNull();
    expect(stackdleGame.decodeNotation("k48.2w:6/5")).toBeNull();
    expect(stackdleGame.decodeNotation("k48.2w:5/5", 2)).toBeNull();
  });
});
