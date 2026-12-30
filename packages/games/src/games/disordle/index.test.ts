import { describe, expect, it } from "vitest";
import { disordleGame } from "./index.js";

describe("disordleGame", () => {
  it("parses winning share text with hints", () => {
    const sample =
      "Disordle #236 [EASY]\n🧠 Warm (72%)\n1. ❄️ 25%\n2. 🔥 85%\n🔎 60%\n3. 🎉 100%\ndisordle.com";
    const parsed = disordleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(236);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(72);
    expect(parsed?.notation).toBe("dsd72w:g25,g85,h60,g100");
    expect(disordleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "72%",
    );
  });

  it("parses puzzle #1 and loss", () => {
    const loss = disordleGame.parse(
      "Disordle #1 [EASY]\n🧠 Cold (40%)\n1. 💩 5%\n2. 🤨 45%\ndisordle.com",
    );
    expect(loss?.puzzleDate).toBe("2026-05-03");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(40);
    expect(loss?.notation).toBe("dsd40x:g5,g45");
  });
});
