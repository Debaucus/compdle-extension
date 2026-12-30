import { describe, expect, it } from "vitest";
import { weakdleGame } from "./index.js";

describe("weakdleGame", () => {
  it("parses a winning share text", () => {
    const sample = `Weakdle 2026-12-24
⚪⬜🟨🟩⬜🟩
🟣🟨🟨🟩🟩⬜
🟢🟩🟩🟩🟩🟩

dentotino.com/weakdle`;
    const parsed = weakdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("weakdle");
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.notation).toBe("wkd3:wWYGWG/pYYGGW/gGGGGG");
  });

  it("parses a losing share text", () => {
    const sample = `Weakdle 2026-12-23
⚪⬜⬜🟨⬜⬜
⚪⬜🟨⬜⬜⬜
🟣🟨⬜⬜🟨⬜
🟣🟨🟨⬜⬜⬜
🟣🟨🟨🟩⬜⬜
🟣🟨🟩🟩⬜⬜

dentotino.com/weakdle`;
    const parsed = weakdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(7);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/6");
    expect(parsed?.notation).toBe("wkdX:wWWYWW/wWYWWW/pYWWYW/pYYWWW/pYYGWW/pYGGWW");
  });
});
