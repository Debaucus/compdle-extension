import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { amountleGame } from "./index.js";

describe("amountleGame parser", () => {
  it("parses standard daily share with streak footer and roundtrips", () => {
    const sample = `Amountle #322 · 442 pts
🎯🟢🟢🟡🟢
top 12% today
🔥 5-day streak
can you beat 442?
https://amountle.dev/s/abc`;

    const parsed = amountleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("amountle");
    expect(parsed?.puzzleNumber).toBe(322);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(442);
    expect(parsed?.maxScore).toBe(500);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("442 pts");
    expect(parsed?.grid).toEqual(["🎯🟢🟢🟡🟢"]);
    expect(parsed?.metadata).toEqual({ points: 442 });
    expect(parsed?.notation).toBe("m442:TGGYG");

    const decoded = amountleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "442 pts",
      grid: ["🎯🟢🟢🟡🟢"],
      metadata: { points: 442 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = amountleGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses hook variants and duel challenge cards", () => {
    const hook = `Amountle #322 · how close can you guess?
🎯🟢🟢🟡🟢 442 pts
can you beat 442?
https://amountle.dev/s/abc`;
    const p1 = amountleGame.parse(hook);
    expect(p1?.score).toBe(442);
    expect(p1?.grid).toEqual(["🎯🟢🟢🟡🟢"]);
    expect(p1?.notation).toBe("m442:TGGYG");

    const duel = `⚔️ Amountle #322 · 442 pts
think you can beat me?
https://amountle.dev/s/abc`;
    const p2 = amountleGame.parse(duel);
    expect(p2?.score).toBe(442);
    expect(p2?.grid).toEqual([]);
    expect(p2?.notation).toBe("m442:");

    const nativeDuel = formatNativeShareText(p2!);
    expect(amountleGame.parse(nativeDuel)?.notation).toBe("m442:");
  });

  it("rejects non-daily modes, rematches, unrelated text, and malformed notations", () => {
    expect(
      amountleGame.parse(`Amountle · Over/Under\n7 in a row\n🟢🟢🟢🟢🟢🟢🟢`),
    ).toBeNull();
    expect(
      amountleGame.parse(`⚔️ Amountle rematch · 410 pts\nfive new rounds`),
    ).toBeNull();
    expect(
      amountleGame.parse(`Amountle #322 (practice) · 400 pts\n🎯🟢🟢🟡🟢`),
    ).toBeNull();
    expect(amountleGame.decodeNotation("m600:TGGYG")).toBeNull();
    expect(amountleGame.decodeNotation("m442:TGGYG", 2)).toBeNull();
  });
});
