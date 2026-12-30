import { describe, expect, it } from "vitest";
import { maptapGame } from "./index.js";

describe("maptap parser", () => {
  it("parses standard MapTap daily share text and roundtrips notation", () => {
    const sample = "www.maptap.gg November 18\n95🎯 82🏆 74🙂 88👑 91🔥\nFinal score: 430";
    const parsed = maptapGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(430);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("430/1000");
    expect(maptapGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "95🎯 82🏆 74🙂 88👑 91🔥",
    ]);
  });

  it("parses weighted MapTap daily scores above 500 up to 1000", () => {
    const sample = "www.maptap.gg December 28\n100🎯 100🎯 98🔥 85💫 98🔥\nFinal score: 945";
    const parsed = maptapGame.parse(sample, { fallbackDate: "2026-12-29" });
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-28");
    expect(parsed?.score).toBe(945);
    expect(parsed?.maxScore).toBe(1000);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("945/1000");
    expect(maptapGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "100🎯 100🎯 98🔥 85💫 98🔥",
    ]);
    expect(maptapGame.decodeNotation(parsed!.notation)?.summaryLabel).toBe("945/1000");
  });

  it("parses perfect 1000 scores with or without commas and rejects > 1000", () => {
    const plain = "www.maptap.gg December 28\n100🎯 100🎯 100🎯 100🎯 100🎯\nFinal score: 1000";
    const comma = "www.maptap.gg December 28\n100🎯 100🎯 100🎯 100🎯 100🎯\nFinal score: 1,000";
    const over = "www.maptap.gg December 28\n100🎯 100🎯 100🎯 100🎯 100🎯\nFinal score: 1001";

    expect(maptapGame.parse(plain, { fallbackDate: "2026-12-29" })?.score).toBe(1000);
    expect(maptapGame.decodeNotation(maptapGame.parse(plain, { fallbackDate: "2026-12-29" })!.notation)?.summaryLabel).toBe("1000/1000");
    expect(maptapGame.parse(comma, { fallbackDate: "2026-12-29" })?.score).toBe(1000);
    expect(maptapGame.parse(over, { fallbackDate: "2026-12-29" })).toBeNull();
  });

  it("parses Discord and named-round variants with Antipode flag", () => {
    const sample =
      "<https://maptap.gg> November 18\n100🤯 ||Tokyo||\n0🪿 ||Auckland||\n85🎉 ||Paris||\n70🙃 ||Lima||\n90🏆 ||Cairo||\nFinal score: 345 Antipode!";
    const parsed = maptapGame.parse(sample, { fallbackDate: "2026-12-23" });
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(345);
    expect(parsed?.metadata?.antipode).toBe(true);
    expect(maptapGame.decodeNotation(parsed!.notation)?.metadata?.antipode).toBe(true);
  });
});
