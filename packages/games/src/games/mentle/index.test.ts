import { describe, expect, it } from "vitest";
import { mentleGame } from "./index.js";

describe("mentleGame", () => {
  it("parses daily Mentle share text", () => {
    const sample = [
      "Mentle No. 95",
      "0:42 · A (95%)",
      "Faster than 88% of players today",
      "4-day streak",
      "",
      "🟪⬜⬜🟪⬜",
      "⬜🟪⬜⬜🟪",
      "⬜⬜🟥🟪⬜",
      "🟪⬜⬜⬜🟪",
      "",
      "https://mentle.gg",
    ].join("\n");
    const parsed = mentleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(95);
    expect(parsed?.puzzleDate).toBe("2026-12-23");
    expect(parsed?.score).toBe(95);
    expect(parsed?.metadata?.timeSeconds).toBe(42);
    expect(parsed?.notation).toBe("mn95:A:42:PWWPW/WPWWP/WWRPW/PWWWP");
    expect(mentleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "95% · A (0:42)",
    );
  });

  it("parses puzzle #1 and rejects Honors mode", () => {
    const day1 = mentleGame.parse(
      "Mentle No. 1\n1:05 · B+ (88%)\n\n⬜⬜⬜⬜⬜\n⬜🟪⬜⬜⬜\n⬜⬜🟥⬜⬜\n⬜⬜⬜⬜🟪\n\nhttps://mentle.gg",
    );
    expect(day1?.puzzleDate).toBe("2026-09-20");
    expect(day1?.score).toBe(88);
    expect(day1?.metadata?.timeSeconds).toBe(65);

    expect(
      mentleGame.parse(
        "Mentle No. 95 — Honors\n0:58 · A (92%)\n\n🟪⬜⬜🟪⬜\n⬜🟪⬜⬜🟪\n⬜⬜🟥🟪⬜\n🟪⬜⬜⬜🟪\n\nhttps://mentle.gg",
      ),
    ).toBeNull();
  });
});
