import { describe, expect, it } from "vitest";
import { takesGame } from "./index.js";

describe("takes parser", () => {
  it("parses timed single-variant Takes share text", () => {
    const sample = [
      "Takes #305",
      "",
      "🟢 Easy: 0:42 (No hints)",
      "🟠 Medium: 1:18 (1 hint)",
      "🔴 Hard: 2:35 (2 hints)",
      "",
      "Play at https://takes.clevergoat.com/?ref=shared",
    ].join("\n");

    const parsed = takesGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(305);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(3);
    expect(parsed?.maxScore).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/3 (4:35)");
    expect(parsed?.notation).toBe("tk:Et42h0/Mt78h1/Ht155h2");

    const decoded = takesGame.decodeNotation(parsed!.notation);
    expect(decoded?.summaryLabel).toBe("3/3 (4:35)");
    expect(decoded?.grid).toEqual(parsed?.grid);
  });

  it("parses untimed and partial multi-variant Takes share text", () => {
    const sample = [
      "Takes #305",
      "",
      "🟢 Easy: ✅ (No hints)",
      "🟠 Medium: 2/2 — 1:20 (1 hint)",
      "🔴 Hard: 1/2 solved",
      "🟣 Expert: Not started",
      "",
      "Play at https://takes.clevergoat.com/?ref=shared",
    ].join("\n");

    const parsed = takesGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(2);
    expect(parsed?.maxScore).toBe(4);
    expect(parsed?.summaryLabel).toBe("2/4");
    expect(parsed?.notation).toBe("tk:Ech0/Mt80h1v2-2/Hi1-2/Xn");

    const decoded = takesGame.decodeNotation(parsed!.notation);
    expect(decoded?.grid).toEqual(parsed?.grid);
  });
});
