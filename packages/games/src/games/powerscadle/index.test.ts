import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { powerscadleGame } from "./index.js";

describe("powerscadleGame parser", () => {
  it("parses standard 8/10 share with trailing space and roundtrips notation & nativeShare", () => {
    const sample = `11/18/2026 Power Scadle Results:
🟩 🟨 ⬛ 🟩 🟩 🟩 🟩 🟩 🟩 🟩 
Score: 8 / 10 (80%)
Play at https://www.powerscadle.com`;

    const parsed = powerscadleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("powerscadle");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleNumber).toBe(686);
    expect(parsed?.score).toBe(8);
    expect(parsed?.maxScore).toBe(10);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("8/10");
    expect(parsed?.grid).toEqual(["🟩🟨⬛🟩🟩🟩🟩🟩🟩🟩"]);
    expect(parsed?.metadata).toEqual({ correct: 8, total: 10 });
    expect(parsed?.notation).toBe("ps8/10:GYBGGGGGGG");

    const decoded = powerscadleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "8/10",
      grid: ["🟩🟨⬛🟩🟩🟩🟩🟩🟩🟩"],
      metadata: { correct: 8, total: 10 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = powerscadleGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
  });

  it("parses 0/10 losses cleanly", () => {
    const loss = `11/18/2026 Power Scadle Results:
🟨 🟨 🟨 🟨 🟨 🟨 🟨 🟨 🟨 🟨
Score: 0 / 10 (0%)
Play at https://www.powerscadle.com`;

    const parsed = powerscadleGame.parse(loss);
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(0);
    expect(parsed?.notation).toBe("ps0/10:YYYYYYYYYY");
  });

  it("rejects invalid dates, mismatched square lengths, unrelated text, and malformed notations", () => {
    expect(
      powerscadleGame.parse(
        `02/30/2026 Power Scadle Results:\n🟩 🟩 🟩\nScore: 3 / 3 (100%)`,
      ),
    ).toBeNull();
    expect(
      powerscadleGame.parse(
        `11/18/2026 Power Scadle Results:\n🟩 🟩 🟩\nScore: 8 / 10 (80%)`,
      ),
    ).toBeNull();
    expect(
      powerscadleGame.parse("Unrelated trivia results today."),
    ).toBeNull();
    expect(powerscadleGame.decodeNotation("ps12/10:GGGGGGGGGG")).toBeNull();
    expect(powerscadleGame.decodeNotation("ps8/10:GYBGGGGGGG", 2)).toBeNull();
  });
});
