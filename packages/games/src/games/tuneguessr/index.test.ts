import { describe, expect, it } from "vitest";
import { tuneguessrGame } from "./index.js";

describe("tuneguessrGame", () => {
  it("parses winning share text", () => {
    const sample =
      "🎵 TuneGuessr #317 3/5\n🟥 ↗️\n🟨 ➡️\n🟩 🎯\n⬜\n⬜\ntuneguessr.net";
    const parsed = tuneguessrGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(317);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("tng3/5:RNE/YE/GT/W/W");
    expect(
      tuneguessrGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/5");
  });

  it("parses puzzle #1 and loss", () => {
    const loss = tuneguessrGame.parse(
      "🎵 TuneGuessr #1 X/5\n🟥 ⬆️\n🟧 ↘️\n🟨 ⬇️\n🟨 ⬅️\n🟧 ↖️\ntuneguessr.net",
    );
    expect(loss?.puzzleDate).toBe("2026-02-11");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(6);
    expect(loss?.notation).toBe("tngX/5:RN/OSE/YS/YW/ONW");
  });
});
