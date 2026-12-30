import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { crayondleGame } from "./index.js";

describe("crayondleGame parser", () => {
  it("parses a Crayondle share and roundtrips notation and native share", () => {
    const sample = `🖍️ Crayondle 2026-11-18
Macaroni and Cheese
█████████░ 91%
https://www.crayondle.com`;
    const parsed = crayondleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("crayondle");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.score).toBe(91);
    expect(parsed?.won).toBe(true);
    expect(parsed?.notation).toBe("cr91");

    const native = formatNativeShareText({
      gameSlug: "crayondle",
      puzzleNumber: parsed!.puzzleNumber,
      puzzleDate: parsed!.puzzleDate,
      score: parsed!.score,
      maxScore: parsed!.maxScore,
      won: parsed!.won,
      notation: parsed!.notation,
      notationVersion: 1,
    });
    const reparsed = crayondleGame.parse(native);
    expect(reparsed?.puzzleDate).toBe("2026-11-18");
    expect(reparsed?.score).toBe(91);
    expect(reparsed?.notation).toBe("cr91");
  });

  it("handles Easy mode asterisk and rejects unrelated text", () => {
    const parsed = crayondleGame.parse(
      `🖍️ Crayondle 2026-11-18\nTickle Me Pink\n████████░░ 84%*\nhttps://www.crayondle.com`,
    );
    expect(parsed?.metadata.easyMode).toBe(true);
    expect(parsed?.notation).toBe("cr84*");
    expect(crayondleGame.parse("Crayondle is cool")).toBeNull();
    expect(crayondleGame.decodeNotation("cr101")).toBeNull();
  });
});
