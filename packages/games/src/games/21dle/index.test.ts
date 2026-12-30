import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { twentyOnedleGame } from "./index.js";

describe("twentyOnedleGame parser", () => {
  it("parses under-21 share and roundtrips notation & nativeShare", () => {
    const sample = `21dle #5
5/21 🤏

1️⃣/1️⃣/1️⃣/1️⃣/1️⃣

play at: https://21dle.com/game/2026-12-18`;

    const parsed = twentyOnedleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("21dle");
    expect(parsed?.puzzleNumber).toBe(5);
    expect(parsed?.puzzleDate).toBe("2026-12-18");
    expect(parsed?.score).toBe(5);
    expect(parsed?.maxScore).toBe(21);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("5/21 🤏");
    expect(parsed?.grid).toEqual(["1️⃣/1️⃣/1️⃣/1️⃣/1️⃣"]);
    expect(parsed?.metadata).toEqual({
      total: 5,
      cards: [1, 1, 1, 1, 1],
      bust: false,
      perfect: false,
    });
    expect(parsed?.notation).toBe("21d5w:1/1/1/1/1");

    const decoded = twentyOnedleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "5/21 🤏",
      grid: ["1️⃣/1️⃣/1️⃣/1️⃣/1️⃣"],
      metadata: {
        total: 5,
        cards: [1, 1, 1, 1, 1],
        bust: false,
        perfect: false,
      },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = twentyOnedleGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
    expect(reparsed?.puzzleDate).toBe("2026-12-18");
  });

  it("parses legacy shortcode bust share and canonicalizes card emojis", () => {
    const bustShortcode = `21dle #3
22/21 :x:

:one::zero:/:three:/:three:/:six:

play at: https://21dle.dragonogs.workers.dev/game/2026-12-16`;

    const parsed = twentyOnedleGame.parse(bustShortcode);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(3);
    expect(parsed?.puzzleDate).toBe("2026-12-16");
    expect(parsed?.score).toBe(0);
    expect(parsed?.won).toBe(false);
    expect(parsed?.summaryLabel).toBe("22/21 ❌");
    expect(parsed?.grid).toEqual(["1️⃣0️⃣/3️⃣/3️⃣/6️⃣"]);
    expect(parsed?.metadata).toEqual({
      total: 22,
      cards: [10, 3, 3, 6],
      bust: true,
      perfect: false,
    });
    expect(parsed?.notation).toBe("21d22x:10/3/3/6");

    const native = formatNativeShareText(parsed!);
    expect(native).toContain("1️⃣0️⃣/3️⃣/3️⃣/6️⃣");
    expect(native).toContain("https://21dle.com/game/2026-12-16");
    expect(twentyOnedleGame.parse(native)?.notation).toBe("21d22x:10/3/3/6");
  });

  it("parses exact 21 win, zero total, unicode bust, and score-only share", () => {
    const perfect = `21dle #1
21/21 🏆

5️⃣/4️⃣/3️⃣/6️⃣/3️⃣

play at: https://21dle.com/game/2026-12-14`;
    const pPerfect = twentyOnedleGame.parse(perfect);
    expect(pPerfect?.puzzleNumber).toBe(1);
    expect(pPerfect?.puzzleDate).toBe("2026-12-14");
    expect(pPerfect?.score).toBe(21);
    expect(pPerfect?.won).toBe(true);
    expect(pPerfect?.summaryLabel).toBe("21/21 🏆");
    expect(pPerfect?.metadata.perfect).toBe(true);
    expect(pPerfect?.notation).toBe("21d21w:5/4/3/6/3");

    const zeroHand = `21dle #2
0/21 🤏

0️⃣`;
    const pZero = twentyOnedleGame.parse(zeroHand);
    expect(pZero?.puzzleDate).toBe("2026-12-15");
    expect(pZero?.score).toBe(0);
    expect(pZero?.won).toBe(true);
    expect(pZero?.notation).toBe("21d0w:0");

    const unicodeBust = `21dle #4
22/21 ❌

1️⃣0️⃣/3️⃣/3️⃣/6️⃣`;
    const pBust = twentyOnedleGame.parse(unicodeBust);
    expect(pBust?.puzzleDate).toBe("2026-12-17");
    expect(pBust?.score).toBe(0);
    expect(pBust?.won).toBe(false);
    expect(pBust?.notation).toBe("21d22x:10/3/3/6");

    const scoreOnly = `21dle #5
19/21 🤏`;
    const pScoreOnly = twentyOnedleGame.parse(scoreOnly);
    expect(pScoreOnly?.puzzleDate).toBe("2026-12-18");
    expect(pScoreOnly?.score).toBe(19);
    expect(pScoreOnly?.won).toBe(true);
    expect(pScoreOnly?.grid).toEqual([]);
    expect(pScoreOnly?.notation).toBe("21d19w");
    expect(twentyOnedleGame.parse(formatNativeShareText(pScoreOnly!))?.notation).toBe(
      "21d19w",
    );
  });

  it("rejects unrelated prose and malformed notations", () => {
    expect(twentyOnedleGame.parse("What a fun card game of 21!")).toBeNull();
    expect(twentyOnedleGame.parse("21dle #5")).toBeNull();
    expect(twentyOnedleGame.decodeNotation("21d22w:11/11")).toBeNull();
    expect(twentyOnedleGame.decodeNotation("21d20x:10/10")).toBeNull();
    expect(twentyOnedleGame.decodeNotation("21d5w:1/1/1/1/1", 2)).toBeNull();
  });
});
