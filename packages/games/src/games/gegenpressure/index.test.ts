import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { gegenpressureGame } from "./index.js";

describe("gegenpressureGame parser", () => {
  it("parses Gegenpressure share with keycap points and target outcome", () => {
    const sample = `#Gegenpressure 75

4️⃣2️⃣ points
✅ Target beaten

💥 6 lines cleared
🔥 14 Gung Ho points

https://playfootball.games/gegenpressure/`;

    const p = gegenpressureGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(75);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(42);
    expect(p?.won).toBe(true);
    expect(p?.notation).toBe("gp42wl6h14");
    expect(gegenpressureGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);
  });
});
