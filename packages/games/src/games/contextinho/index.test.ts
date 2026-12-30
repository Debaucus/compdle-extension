import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { contextinhoGame } from "./index.js";

describe("contextinhoGame parser", () => {
  it("parses Contextinho solved and failed shares", () => {
    const sample = `#Contextinho 850 solved in 14 guesses and 2 hints\n\n🟩 4\n🟧 6\n🟥 4\n#PlayFootballGames\nhttps://playfootball.games/contextinho/`;
    const p = contextinhoGame.parse(sample);
    expect(p).not.toBeNull();
    expect(p?.puzzleNumber).toBe(850);
    expect(p?.puzzleDate).toBe("2026-12-26");
    expect(p?.score).toBe(14);
    expect(p?.won).toBe(true);
    expect(p?.notation).toBe("ctxw14h2:g4o6r4");
    expect(contextinhoGame.parse(formatNativeShareText(p!))?.notation).toBe(p?.notation);
  });
});
