import { describe, expect, it } from "vitest";
import { marathondleGame } from "./index.js";

describe("marathondleGame", () => {
  it("parses Marathondle win share text", () => {
    const sample =
      "Marathondle 2026-12-24\n3/6\n🟥🟩🟥🟩🟥\n🟩🟩🟥🟩🟩\n🟩🟩🟩🟩🟩\nhttps://marathondle.com/";
    const parsed = marathondleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.puzzleNumber).toBe(20261224);
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("mrd3m6:RGRGR/GGRGG/GGGGG");
    const decoded = marathondleGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("3/6");
    expect(decoded?.grid).toEqual(["🟥🟩🟥🟩🟥", "🟩🟩🟥🟩🟩", "🟩🟩🟩🟩🟩"]);
  });

  it("handles loss and rejects Core mode variant", () => {
    const loss = marathondleGame.parse(
      "Marathondle 2026-12-20\nX/6\n🟥🟥🟥🟥🟥\n🟥🟩🟥🟥🟥\n🟥🟩🟩🟥🟥\n🟥🟩🟩🟥🟥\n🟩🟩🟩🟥🟥\n🟩🟩🟩🟩🟥\nhttps://marathondle.com/",
    );
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.summaryLabel).toBe("X/6");
    expect(
      marathondleGame.parse(
        "Marathondle Core 2026-12-24\n2/6\n🟥🟩🟩\n🟩🟩🟩\nhttps://marathondle.com/cores",
      ),
    ).toBeNull();
  });
});
