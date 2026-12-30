import { describe, expect, it } from "vitest";
import { packleGame } from "./index.js";

describe("packle parser", () => {
  it("parses winning Packle share text and roundtrips notation", () => {
    const parsed = packleGame.parse("Packle 11/18 ⬇️⬆️🎉", { fallbackDate: "2026-12-23" });
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("pk3:HLW");
    const decoded = packleGame.decodeNotation(parsed!.notation);
    expect(decoded?.grid).toEqual(["⬇️⬆️🎉"]);
  });

  it("parses losing Packle share text", () => {
    const parsed = packleGame.parse("Packle 11/18 ⬇️⬆️⬇️ ❌", { fallbackDate: "2026-12-23" });
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X");
    expect(parsed?.notation).toBe("pkX:HLH");
  });
});
