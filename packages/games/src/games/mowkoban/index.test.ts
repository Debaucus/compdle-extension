import { describe, expect, it } from "vitest";
import { mowkobanGame } from "./index.js";

describe("mowkobanGame", () => {
  it("parses Mowkoban share text with streak", () => {
    const sample =
      "Mowkoban 2026-12-24\n+4 (01:23) 🔥 5\nhttps://mowkoban.com/?s=share";
    const parsed = mowkobanGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(4);
    expect(parsed?.metadata.seconds).toBe(83);
    expect(parsed?.metadata.streak).toBe(5);
    expect(parsed?.notation).toBe("mwk4t83s5");
    expect(
      mowkobanGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("+4 (01:23)");
  });

  it("parses par +0 run without streak", () => {
    const par = mowkobanGame.parse(
      "Mowkoban 2026-12-08\n+0 (00:45)\nhttps://mowkoban.com/?s=share",
    );
    expect(par?.score).toBe(0);
    expect(par?.notation).toBe("mwk0t45");
  });
});
