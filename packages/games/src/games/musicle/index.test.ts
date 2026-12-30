import { describe, expect, it } from "vitest";
import { musicleGame } from "./index.js";

describe("musicleGame", () => {
  it("parses daily Musicle share text", () => {
    const sample =
      "Musicle / Pop #1778 (2/3) [🔥]\n\n🟩 🟥 🟩 \n🟩 🟥 🟩 \n🟩 🟥 🟩 \n🟩 🟥 🟩 \n\nhttps://musicle.app/pop";
    const parsed = musicleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1778);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(2);
    expect(parsed?.metadata.flavor).toBe("Pop");
    expect(parsed?.notation).toBe("msc2/3:GRGh");
    expect(musicleGame.decodeNotation(parsed!.notation, 1)?.summaryLabel).toBe(
      "2/3",
    );
  });

  it("parses 0/3 loss and puzzle #1", () => {
    const loss = musicleGame.parse(
      "Musicle / Rock #1 (0/3)\n\n🟥 🟥 🟥 \n\nhttps://musicle.app/rock",
    );
    expect(loss?.puzzleDate).toBe("2022-02-11");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(0);
    expect(loss?.notation).toBe("msc0/3:RRR");
  });
});
