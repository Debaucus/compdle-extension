import { describe, expect, it } from "vitest";
import { strandssportsGame } from "./index.js";

describe("strandssportsGame", () => {
  it("parses Strands: Sports Edition share text with leading ZWSP", () => {
    const sample =
      '\u200bStrands: Sports Edition #65\n"Court vision"\n\n🟢 🟢 🟠 🟢\n💡 🟢 🟢 🟢\n\nPlay the puzzle: https://www.nytimes.com/athletic/strands-sports-edition/';
    const parsed = strandssportsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(65);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(1);
    expect(parsed?.summaryLabel).toBe("1 hint");
    expect(parsed?.notation).toBe("ssp:GGOG/HGGG");
    const decoded = strandssportsGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("1 hint");
    expect(decoded?.grid).toEqual(["🟢 🟢 🟠 🟢", "💡 🟢 🟢 🟢"]);
  });

  it("handles zero hints and puzzle #1 launch date", () => {
    const sample =
      "Strands: Sports Edition #1\n\"Tip-off\"\n\n🟠 🟢 🟢 🟢\n🟢 🟢\n\nPlay the puzzle: https://www.nytimes.com/athletic/strands-sports-edition/";
    const parsed = strandssportsGame.parse(sample);
    expect(parsed?.puzzleDate).toBe("2026-10-21");
    expect(parsed?.score).toBe(0);
    expect(parsed?.summaryLabel).toBe("No hints");
  });
});
