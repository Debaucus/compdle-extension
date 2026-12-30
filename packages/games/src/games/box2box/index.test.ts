import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { box2boxGame } from "./index.js";

describe("box2boxGame parser", () => {
  it("parses Box2Box share with time and difficulty level", () => {
    const sample = `Box2Box #Box2Box 1 321\n\n1️⃣2️⃣3️⃣\n4️⃣*️⃣2️⃣\n1️⃣3️⃣2️⃣\n\nCLEARED IN: 1:42\nSCORE: 25\nLEVEL: Hard\n\n#PlayFootballGames\nhttps://playfootball.games/box2box/european-league/`;
    const p = box2boxGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(1321);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(25);
    expect(p?.won).toBe(true);
    expect(p?.metadata).toEqual({ score: 25, seconds: 102, level: "Hard" });
    expect(p?.notation).toBe("b2b25t102lH:123/4*2/132");
    expect(box2boxGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);
  });
});
