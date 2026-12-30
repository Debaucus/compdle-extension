import { describe, expect, it } from "vitest";
import { compareGameScores } from "../../registry.js";
import { connectionsGame } from "./index.js";

describe("connectionsGame parser", () => {
  it("parses a perfect reverse-rainbow Connections game", () => {
    const sample = `Connections
Puzzle #523
🟪🟪🟪🟪
🟦🟦🟦🟦
🟩🟩🟩🟩
🟨🟨🟨🟨`;

    const parsed = connectionsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("connections");
    expect(parsed?.puzzleNumber).toBe(523);
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(0);
    expect(parsed?.summaryLabel).toBe("Perfect (0 mistakes)");
    expect(parsed?.metadata).toEqual({
      mistakes: 0,
      solvedCategories: 4,
      reverseRainbow: true,
    });
  });

  it("parses a win with 2 mistakes", () => {
    const sample = `Connections
Puzzle #524
🟨🟨🟨🟨
🟩🟦🟩🟩
🟩🟩🟩🟩
🟦🟪🟦🟦
🟦🟦🟦🟦
🟪🟪🟪🟪`;

    const parsed = connectionsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(2);
    expect(parsed?.summaryLabel).toBe("2 mistakes");
  });

  it("parses a loss with 4 mistakes", () => {
    const sample = `Connections
Puzzle #525
🟨🟨🟨🟨
🟩🟦🟪🟨
🟩🟦🟪🟨
🟩🟦🟪🟨
🟩🟦🟪🟨`;

    const parsed = connectionsGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(4);
    expect(parsed?.summaryLabel).toBe("X (1/4)");
  });

  it("ranks Connections losses with more solved categories ahead of fewer solved categories", () => {
    const fiona = connectionsGame.parse(`Connections
Puzzle #1286
🟦🟦🟦🟦
🟨🟪🟨🟨
🟪🟨🟨🟨
🟩🟩🟩🟩
🟨🟪🟪🟪
🟨🟪🟪🟪`)!;
    const debaucus = connectionsGame.parse(`Connections
Puzzle #1286
🟦🟩🟦🟦
🟩🟩🟪🟦
🟦🟦🟦🟦
🟩🟪🟩🟩
🟩🟪🟩🟩`)!;
    const threeSolved = connectionsGame.parse(`Connections
Puzzle #1286
🟨🟨🟨🟨
🟩🟩🟩🟩
🟦🟦🟦🟦
🟪🟨🟪🟪
🟪🟨🟪🟪
🟪🟨🟪🟪
🟪🟨🟪🟪`)!;
    const zeroSolved = connectionsGame.parse(`Connections
Puzzle #1286
🟨🟩🟦🟪
🟨🟩🟦🟪
🟨🟩🟦🟪
🟨🟩🟦🟪`)!;
    const winPerfect = connectionsGame.parse(`Connections
Puzzle #1286
🟨🟨🟨🟨
🟩🟩🟩🟩
🟦🟦🟦🟦
🟪🟪🟪🟪`)!;
    const winThreeMistakes = connectionsGame.parse(`Connections
Puzzle #1286
🟨🟪🟨🟨
🟨🟪🟨🟨
🟨🟪🟨🟨
🟨🟨🟨🟨
🟩🟩🟩🟩
🟦🟦🟦🟦
🟪🟪🟪🟪`)!;

    expect(fiona.summaryLabel).toBe("X (2/4)");
    expect(debaucus.summaryLabel).toBe("X (1/4)");
    expect(compareGameScores("connections", fiona, debaucus)).toBeLessThan(0);
    expect(compareGameScores("connections", debaucus, fiona)).toBeGreaterThan(0);

    // Equal solved categories & mistakes tie
    const debaucusTie = connectionsGame.parse(`Connections
Puzzle #1286
🟨🟨🟨🟨
🟩🟩🟩🟦
🟩🟩🟩🟦
🟩🟩🟩🟦
🟩🟩🟩🟦`)!;
    expect(compareGameScores("connections", debaucus, debaucusTie)).toBe(0);

    // Full ordering: win(0) < win(3) < X(3/4) < X(2/4) < X(1/4) < X(0/4) < gaveUp
    const ordered = [
      { id: "gaveUp", won: false, score: 0, gaveUp: true },
      { id: "x0", ...zeroSolved },
      { id: "x1", ...debaucus },
      { id: "x2", ...fiona },
      { id: "x3", ...threeSolved },
      { id: "w3", ...winThreeMistakes },
      { id: "w0", ...winPerfect },
    ].sort((a, b) => compareGameScores("connections", a, b));

    expect(ordered.map((x) => x.id)).toEqual([
      "w0",
      "w3",
      "x3",
      "x2",
      "x1",
      "x0",
      "gaveUp",
    ]);

    // Missing notation falls back cleanly and stays transitive
    expect(
      compareGameScores(
        "connections",
        fiona,
        { won: false, score: 4, notation: null },
      ),
    ).toBeLessThan(0);
    expect(
      compareGameScores(
        "connections",
        { won: false, score: 4, notation: null },
        { won: false, score: 4, notation: null },
      ),
    ).toBe(0);
  });
});
