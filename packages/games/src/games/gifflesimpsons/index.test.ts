import { describe, expect, it } from "vitest";
import { gifflesimpsonsGame } from "./index.js";

describe("gifflesimpsonsGame", () => {
  it("parses winning share text", () => {
    const sample = "#gifflesimpsons1033 🍩 3/6\n\n🟥🟨🟩⬛⬛⬛\n\ngiffle.com/simpsons";
    const parsed = gifflesimpsonsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1033);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("gs3/6:RYGBBB");
    expect(
      gifflesimpsonsGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses loss share text and puzzle #1", () => {
    const loss = gifflesimpsonsGame.parse(
      "#gifflesimpsons1 🍩 X/6\n\n🟥🟨🟥🟨🟥🟥\n\ngiffle.com/simpsons",
    );
    expect(loss?.puzzleDate).toBe("2024-02-25");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("gsX/6:RYRYRR");
  });
});
