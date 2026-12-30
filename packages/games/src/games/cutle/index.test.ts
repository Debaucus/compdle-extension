import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { cutleGame } from "./index.js";

describe("cutleGame parser", () => {
  it("parses 50:50 perfect cut and roundtrips notation & nativeShare", () => {
    const sample =
      "Cutle #360: 🎉 50:50 🎉 (2026-11-18) - https://pfiffel.com/cutle";

    const parsed = cutleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("cutle");
    expect(parsed?.puzzleNumber).toBe(360);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(50);
    expect(parsed?.maxScore).toBe(50);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("50:50");
    expect(parsed?.grid).toEqual(["🎉 50:50 🎉"]);
    expect(parsed?.metadata).toEqual({ left: 50, right: 50 });
    expect(parsed?.notation).toBe("c50:50");

    const decoded = cutleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "50:50",
      grid: ["🎉 50:50 🎉"],
      metadata: { left: 50, right: 50 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = cutleGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses Best archive shares and sub-48 non-winning cuts", () => {
    const best =
      "Cutle #360 Best: ✔ 49:51 ✔ (2026-11-18) - https://pfiffel.com/cutle/?d=2026-11-18";
    const p1 = cutleGame.parse(best);
    expect(p1?.won).toBe(true);
    expect(p1?.score).toBe(49);
    expect(p1?.summaryLabel).toBe("49:51");
    expect(p1?.grid).toEqual(["✔ 49:51 ✔"]);
    expect(p1?.notation).toBe("c49:51");

    const miss =
      "Cutle #360: 46:54 (2026-11-18) - https://pfiffel.com/cutle";
    const p2 = cutleGame.parse(miss);
    expect(p2?.won).toBe(false);
    expect(p2?.score).toBe(46);
    expect(p2?.grid).toEqual(["46:54"]);
    expect(p2?.notation).toBe("c46:54");
  });

  it("rejects My Cutle Progress summaries, invalid ratios, and malformed notations", () => {
    expect(
      cutleGame.parse("My Cutle Progress: 🎉 12/20 solved - https://pfiffel.com/cutle"),
    ).toBeNull();
    expect(
      cutleGame.parse("Cutle #360: 40:50 (2026-11-18) - https://pfiffel.com/cutle"),
    ).toBeNull();
    expect(cutleGame.decodeNotation("c40:50")).toBeNull();
    expect(cutleGame.decodeNotation("c50:50", 2)).toBeNull();
  });
});
