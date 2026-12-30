import { describe, expect, it } from "vitest";
import { popculturedGame } from "./index.js";

describe("popculturedGame", () => {
  it("parses PopCultured share text and roundtrips notation", () => {
    const sample =
      "#PopCultured #1680\n🟧🟨🟩\n🔼🔽🔨\nhttps://histordle.com/popcultured/";
    const parsed = popculturedGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(1680);
    expect(parsed?.puzzleDate).toBe("2026-12-24");
    expect(parsed?.score).toBe(3);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("pcl3:OYG/UDH");
    const decoded = popculturedGame.decodeNotation(parsed!.notation, 1);
    expect(decoded?.summaryLabel).toBe("3/6");
    expect(decoded?.grid).toEqual(["🟧🟨🟩", "🔼🔽🔨"]);
  });

  it("handles #gimmedirection mode, loss, and puzzle #1 epoch date", () => {
    const loss = popculturedGame.parse(
      "#PopCultured #1 #gimmedirection\n⬛🟫🟥🟧🟨🟨\n🔼🔼🔽🔼🔽🔽\nhttps://histordle.com/popcultured/",
    );
    expect(loss?.puzzleDate).toBe("2022-05-20");
    expect(loss?.won).toBe(false);
    expect(loss?.score).toBe(7);
    expect(loss?.metadata.gimmeDirection).toBe(true);
    expect(loss?.notation).toBe("pclXd:KBROYY/UUDUDD");
  });
});
