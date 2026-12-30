import { describe, expect, it } from "vitest";
import { strandsGame } from "./index.js";

describe("strandsGame parser", () => {
  it("parses a standard multi-line Strands share with hints", () => {
    const sample = `Strands #256
“Mark my words”
🔵🔵🟡🔵
🔵🔵💡🔵`;

    const parsed = strandsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("strands");
    expect(parsed?.puzzleNumber).toBe(256);
    expect(parsed?.puzzleDate).toBe("2024-11-14");
    expect(parsed?.score).toBe(1);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("1 hint");
    expect(parsed?.grid).toEqual(["🔵🔵🟡🔵", "🔵🔵💡🔵"]);
  });

  it("parses a single-line hint-free Strands share", () => {
    const sample = `Strands #1 “Mark my words” 🟡🔵🔵🔵🔵🔵🔵`;
    const parsed = strandsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1);
    expect(parsed?.puzzleDate).toBe("2024-03-04");
    expect(parsed?.score).toBe(0);
    expect(parsed?.summaryLabel).toBe("No hints");
  });
});
