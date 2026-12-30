import { describe, expect, it } from "vitest";
import { heardletvthemesGame } from "./index.js";

describe("heardletvthemesGame", () => {
  it("parses winning share text", () => {
    const sample =
      "Heardle TV Themes #1119\n\n🔉⬛🟨🟩⬜⬜⬜\n\n#Heardle #TVThemes #Music\n\nhttps://tv.heardledecades.xyz";
    const parsed = heardletvthemesGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1119);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.won).toBe(true);
    expect(parsed?.score).toBe(3);
    expect(parsed?.notation).toBe("htv3/6:BYGWWW");
    expect(
      heardletvthemesGame.decodeNotation(parsed!.notation, 1)?.summaryLabel,
    ).toBe("3/6");
  });

  it("parses puzzle #1 and loss", () => {
    const loss = heardletvthemesGame.parse(
      "Heardle TV Themes #1\n\n🔇⬛⬛🟥🟥🟨⬛\n\n#Heardle #TVThemes #Music\n\nhttps://tv.heardledecades.xyz",
    );
    expect(loss?.puzzleDate).toBe("2023-12-02");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.notation).toBe("htvX/6:BBRRYB");
  });
});
