import { describe, expect, it } from "vitest";
import { zoomoutGame } from "./index.js";

describe("zoomoutGame", () => {
  it("parses a winning share text", () => {
    const sample = `🔎 ZoomOut 2026-12-24: 🟥🟧🟩⬛⬛ 😎
https://zoomout.videoludid.com/daily/2026-12-24`;
    const parsed = zoomoutGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("zoomout");
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/5");
    expect(parsed?.notation).toBe("zmo3:ROGBB");
  });

  it("parses a losing share text with franchise overlap", () => {
    const sample = `🔎 ZoomOut 2026-12-23: 🟥🟥🟥🟥🟧 😩
https://zoomout.videoludid.com/daily/2026-12-23`;
    const parsed = zoomoutGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(6);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("X/5");
    expect(parsed?.notation).toBe("zmoXo:RRRRO");
  });
});
