import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { dogglemixedGame } from "./index.js";

const FULL_WIN_2 = [
  "Do you know the breed of this dog?",
  "",
  "Play the dog guessing game at: https://doggle.app ",
  "",
  "DOGGLE #1486",
  "2/2",
  "🐶  🔻",
  "\u25AB\uFE0F  🐶",
  "\u25AB\uFE0F  \u25AB\uFE0F",
  "\u25AB\uFE0F  \u25AB\uFE0F",
  "\u25AB\uFE0F  \u25AB\uFE0F",
].join("\n");

const PARTIAL_1 = [
  "Do you know the breed of this dog?",
  "",
  "Play the dog guessing game at: https://doggle.app ",
  "",
  "DOGGLE #1486",
  "1/2",
  "🔻  🐶",
  "🔻  \u25AB\uFE0F",
  "🔻  \u25AB\uFE0F",
  "🔻  \u25AB\uFE0F",
  "🔻  \u25AB\uFE0F",
].join("\n");

const LOSS_0 = [
  "DOGGLE #1486",
  "0/2",
  "🔻  🔻",
  "🔻  🔻",
  "🔻  🔻",
  "🔻  🔻",
  "🔻  🔻",
].join("\n");

describe("dogglemixedGame", () => {
  it("parses a 2/2 Mixed Breed win share with VS16 and two-space separator", () => {
    const parsed = dogglemixedGame.parse(FULL_WIN_2);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("dogglemixed");
    expect(parsed?.puzzleNumber).toBe(1486);
    expect(parsed?.puzzleDate).toBe("2026-12-30");
    expect(parsed?.score).toBe(2);
    expect(parsed?.maxScore).toBe(2);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("2/2");
    expect(parsed?.notation).toBe("dgm2:GR/EG/EE/EE/EE");
    expect(parsed?.metadata.attempts).toBe(2);
    expect(dogglemixedGame.decodeNotation(parsed!.notation)).toEqual({
      summaryLabel: "2/2",
      grid: [
        "🐶  🔻",
        "\u25AB\uFE0F  🐶",
        "\u25AB\uFE0F  \u25AB\uFE0F",
        "\u25AB\uFE0F  \u25AB\uFE0F",
        "\u25AB\uFE0F  \u25AB\uFE0F",
      ],
      metadata: { won: true, breedsCorrect: 2, attempts: 2 },
    });
  });

  it("treats 1/2 as won=false matching Doggle's end-of-game modal", () => {
    const parsed = dogglemixedGame.parse(PARTIAL_1);
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(1);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("1/2");
    expect(parsed?.notation).toBe("dgm1:RG/RE/RE/RE/RE");
  });

  it("parses a 0/2 loss and supports single-space column separators", () => {
    expect(dogglemixedGame.parse(LOSS_0)?.won).toBe(false);
    expect(dogglemixedGame.parse(LOSS_0)?.notation).toBe("dgm0:RR/RR/RR/RR/RR");

    const singleSpace = "DOGGLE #1,486\n2/2\n🐶 🐶\n\u25AB \u25AB\n\u25AB \u25AB\n\u25AB \u25AB\n\u25AB \u25AB";
    const parsed = dogglemixedGame.parse(singleSpace);
    expect(parsed?.puzzleNumber).toBe(1486);
    expect(parsed?.score).toBe(2);
    expect(parsed?.notation).toBe("dgm2:GG/EE/EE/EE/EE");
  });

  it("parses locale thousands separators on puzzle numbers", () => {
    for (const num of ["1,486", "1 486", "1\u00a0486", "1\u202f486", "1.486", "1'486"]) {
      const parsed = dogglemixedGame.parse(
        `DOGGLE #${num}\n2/2\n🐶  🐶\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F`,
      );
      expect(parsed?.puzzleNumber).toBe(1486);
    }
  });

  it("breaks ties on 2/2 by fewer attempts used", () => {
    const fast = dogglemixedGame.parse(
      "DOGGLE #1486\n2/2\n🐶  🐶\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F",
    )!;
    const slow = dogglemixedGame.parse(FULL_WIN_2)!;
    expect(dogglemixedGame.compareScores!(fast, slow)).toBeLessThan(0);
    expect(dogglemixedGame.compareScores!(slow, fast)).toBeGreaterThan(0);
  });

  it("rejects Single Breed shares and mismatched score counts", () => {
    const single = "DOGGLE #1486\n🔻\n🐶\n\u25AB\uFE0F\n\u25AB\uFE0F\n\u25AB\uFE0F";
    expect(dogglemixedGame.parse(single)).toBeNull();
    const mismatch = "DOGGLE #1486\n2/2\n🔻  🐶\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F\n\u25AB\uFE0F  \u25AB\uFE0F";
    expect(dogglemixedGame.parse(mismatch)).toBeNull();
  });

  it("round-trips through nativeShare", () => {
    const parsed = dogglemixedGame.parse(FULL_WIN_2)!;
    const shared = formatNativeShareText(parsed);
    expect(shared).toBe(FULL_WIN_2);
    expect(dogglemixedGame.parse(shared)).toEqual(parsed);
  });
});
