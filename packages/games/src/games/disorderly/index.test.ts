import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { disorderlyGame } from "./index.js";

describe("disorderlyGame parser", () => {
  it("parses a win with prompt, fallbackDate, notation & nativeShare roundtrip", () => {
    const sample = `I just played Disorderly! - Order these movies from oldest to newest
https://playdisorderly.com/game/L96i4v

1️⃣ 🔴 🟢 🔴 🟢
2️⃣ 🟢 🟢 🟢 🟢
3️⃣ 🔴 🔴 🟢 🟢
4️⃣ 🔴 🔴 🟢 🟢
5️⃣ 🔴 🟢 🟢 🟢
6️⃣ 🟢 🟢 🟢 🟢`;

    const parsed = disorderlyGame.parse(sample, { fallbackDate: "2026-11-18" });
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("disorderly");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleTitle).toBe("Order these movies from oldest to newest");
    expect(parsed?.score).toBe(4);
    expect(parsed?.maxScore).toBe(10);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("4 guesses");
    expect(parsed?.metadata).toEqual({ guesses: 4 });
    expect(parsed?.notation).toBe("g4w:RGRG/GGGG/RRGG/RRGG/RGGG/GGGG");

    const decoded = disorderlyGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "4 guesses",
      grid: [
        "1️⃣ 🔴 🟢 🔴 🟢",
        "2️⃣ 🟢 🟢 🟢 🟢",
        "3️⃣ 🔴 🔴 🟢 🟢",
        "4️⃣ 🔴 🔴 🟢 🟢",
        "5️⃣ 🔴 🟢 🟢 🟢",
        "6️⃣ 🟢 🟢 🟢 🟢",
      ],
      metadata: { guesses: 4 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = disorderlyGame.parse(native, { fallbackDate: "2026-11-18" });
    expect(reparsed?.notation).toBe(parsed?.notation);
    expect(reparsed?.puzzleTitle).toBe("Order these movies from oldest to newest");
  });

  it("parses an incomplete/loss run when final column has red circles", () => {
    const loss = `I just played Disorderly! - Sort these inventions chronologically
https://playdisorderly.com/game/Ab12Cd

1️⃣ 🔴 🔴 🔴
2️⃣ 🟢 🟢 🟢
3️⃣ 🔴 🟢 🔴
4️⃣ 🟢 🟢 🟢
5️⃣ 🔴 🟢 🟢
6️⃣ 🔴 🟢 🔴`;

    const parsed = disorderlyGame.parse(loss, { fallbackDate: "2026-11-18" });
    expect(parsed?.won).toBe(false);
    expect(parsed?.score).toBe(3);
    expect(parsed?.summaryLabel).toBe("X (3 guesses)");
    expect(parsed?.notation).toBe("g3x:RRR/GGG/RGR/GGG/RGG/RGR");
  });

  it("rejects unrelated prose, mismatched row lengths, and malformed notations", () => {
    expect(
      disorderlyGame.parse("What a disorderly room that was!"),
    ).toBeNull();
    expect(
      disorderlyGame.parse(
        "I just played Disorderly! - Bad grid\n1️⃣ 🟢 🔴\n2️⃣ 🟢\n3️⃣ 🟢 🟢",
      ),
    ).toBeNull();
    expect(disorderlyGame.decodeNotation("g4w:RGRG/GG")).toBeNull();
    expect(
      disorderlyGame.decodeNotation("g4w:RGRG/GGGG/RRGG", 2),
    ).toBeNull();
  });
});
