import { describe, expect, it } from "vitest";
import { silksongdleGame } from "./index.js";

describe("silksongdleGame", () => {
  it("parses a classic mode winning share text with 6-column emoji rows", () => {
    const sample = `I found today's Silksongdle character in classic mode in 3 tries.

🟥🟧🟩🟥🟥🟥
🟩🟩🟩🟧🟩🟥
🟩🟩🟩🟩🟩🟩

Play at Silksongdle.com`;
    const parsed = silksongdleGame.parse(sample, { fallbackDate: "2026-12-24" });
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("silksongdle");
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3 tries (classic)");
    expect(parsed?.notation).toBe("ssdc3w:ROGRRR/GGGOGR/GGGGGG");
  });

  it("parses a classic mode give-up share text", () => {
    const sample = `I gave up on today's Silksongdle character in classic mode after 2 guesses.

🟥🟧🟥🟥🟥🟥
🟥🟩🟥🟧🟥🟥

Play at Silksongdle.com`;
    const parsed = silksongdleGame.parse(sample, { fallbackDate: "2026-12-24" });
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(2);
    expect(parsed?.won).toBe(false);
    expect(parsed?.gaveUp).toBe(true);
    expect(parsed?.notation).toBe("ssdc2x:RORRRR/RGRORR");
  });

  it("parses alternate modes such as journal and location", () => {
    const journal = silksongdleGame.parse(
      "I found today's Silksongdle enemy in hunter's journal mode in 1 try.\n\nPlay at silksongdle.com",
      { fallbackDate: "2026-12-24" },
    );
    expect(journal?.notation).toBe("ssdj1w");
    expect(journal?.summaryLabel).toBe("1 try (hunter's journal)");

    const loc = silksongdleGame.parse(
      "I found today's Silksongdle location (Moss Grotto) in 4 tries.\n\nPlay at silksongdle.com",
      { fallbackDate: "2026-12-24" },
    );
    expect(loc?.notation).toBe("ssdl4w");
    expect(loc?.score).toBe(4);
  });
});
