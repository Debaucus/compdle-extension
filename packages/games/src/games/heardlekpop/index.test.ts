import { describe, expect, it } from "vitest";
import { heardlekpopGame } from "./index.js";

describe("heardlekpopGame", () => {
  it("parses Hook mode win share text", () => {
    const sample =
      "Heardle K-Pop! #1519 · 🎤 Hook\n\n🔉⬛️🟨🟩⬜️⬜️⬜️\n\n#Heardle #kpop #k-pop\n\nhttps://kpop.heardledecades.com";
    const parsed = heardlekpopGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1519);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("hkp3/6:BYGWWW:h");
    expect(
      heardlekpopGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses Classic mode 1-guess win without speaker emoji and loss", () => {
    const fast = heardlekpopGame.parse(
      "Heardle K-Pop! #1 · 🎵 Classic · ⏱️ Custom\n\n  🟩⬜️⬜️⬜️⬜️⬜️\n\n#Heardle #kpop #k-pop\n\nhttps://kpop.heardledecades.com",
    );
    expect(fast?.puzzleDate).toBe("2022-10-28");
    expect(fast?.score).toBe(1);
    expect(fast?.notation).toBe("hkp1/6:GWWWWW:cu");

    const loss = heardlekpopGame.parse(
      "Heardle K-Pop! #100 · 🎤 Hook\n\n🔇⬛️⬛️🟥🟨🟥⬛️\n\n#Heardle #kpop #k-pop\n\nhttps://kpop.heardledecades.com",
    );
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("hkpX/6:BBRYRB:h");
  });
});
