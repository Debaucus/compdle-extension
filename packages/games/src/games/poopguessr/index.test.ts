import { describe, expect, it } from "vitest";
import { poopguessrGame } from "./index.js";

describe("poopguessrGame", () => {
  it("parses winning share text", () => {
    const sample =
      "💩 Poopguessr #207 3/6\n🟥🟨🟥🟥🟨\n🟨🟨🟩🟨🟩\n🟩🟩🟩🟩🟩\nhttps://poopguessr.com/";
    const parsed = poopguessrGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(207);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("ppg3/6:RYRRY/YYGYG/GGGGG");
    expect(
      poopguessrGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses puzzle #1 and loss", () => {
    const loss = poopguessrGame.parse(
      "💩 Poopguessr #1 X/6\n🟥🟥🟨🟥🟥\n🟥🟨🟥🟥🟨\nhttps://poopguessr.com/",
    );
    expect(loss?.puzzleDate).toBe("2026-06-01");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("ppgX/6:RRYRR/RYRRY");
  });
});
