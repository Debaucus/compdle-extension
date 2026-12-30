import { describe, expect, it } from "vitest";
import { jingleGame } from "./index.js";

describe("jingleGame", () => {
  it("parses Jingle.rs share text with percentile", () => {
    const sample =
      "I scored 4500 on Jingle challenge #951! I finished in 0:34 and placed in the top 12.3%, can you beat me? https://jingle.rs\n\n1000 🟢\n850 🟡\n1000 🟢\n650 🟡\n1000 🟢";
    const parsed = jingleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(951);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(4500);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("jng4500t34p123:1000-850-1000-650-1000");
    const decoded = jingleGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("4,500/5,000");
    expect(decoded?.grid).toEqual([
      "1000 🟢",
      "850 🟡",
      "1000 🟢",
      "650 🟡",
      "1000 🟢",
    ]);
  });

  it("handles first place share and puzzle #1 epoch date", () => {
    const first = jingleGame.parse(
      "I scored 5000 on Jingle challenge #1! I finished in 0:18 and achieved first place! You can't beat me. https://jingle.rs\n\n1000 🟢\n1000 🟢\n1000 🟢\n1000 🟢\n1000 🟢",
    );
    expect(first?.puzzleDate).toBe("2024-05-18");
    expect(first?.metadata.firstPlace).toBe(true);
    expect(first?.notation).toBe("jng5000t18f:1000-1000-1000-1000-1000");
  });
});
