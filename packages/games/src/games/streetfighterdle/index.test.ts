import { describe, expect, it } from "vitest";
import { streetfighterdleGame } from "./index.js";

describe("streetfighterdleGame", () => {
  it("parses a winning US-date share text", () => {
    const sample = `I found #StreetFighterdle 12/24/2026 in 3/6 (medium) ⚔️
🟥🟥🟩🟥🟩🟥🟩
🟩🟥🟩🟩🟩🟩🟥
🟩🟩🟩🟩🟩🟩🟩

https://streetfighterdle.com`;
    const parsed = streetfighterdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("streetfighterdle");
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("3/6");
    expect(parsed?.notation).toBe("sfd3:RRGRGRG/GRGGGGR/GGGGGGG");
  });

  it("parses an ISO-date 1-try easy share text", () => {
    const sample = `I found #StreetFighterdle 2026-12-23 in 1/6 (easy) ⚔️
🟩🟩🟩🟩🟩🟩🟩

https://streetfighterdle.com`;
    const parsed = streetfighterdleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(1);
    expect(parsed?.notation).toBe("sfd1:GGGGGGG");
  });
});
