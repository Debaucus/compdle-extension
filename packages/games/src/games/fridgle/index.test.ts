import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { fridgleGame } from "./index.js";

describe("fridgleGame parser", () => {
  it("parses microblog poem share and roundtrips notation & nativeShare", () => {
    const sample = `“quiet silver rain
falls softly on the blue glass”

— #fridgle 96
https://fridgle.net/p/abc123`;

    const parsed = fridgleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("fridgle");
    expect(parsed?.puzzleNumber).toBe(96);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleTitle).toBe("quiet silver rain");
    expect(parsed?.score).toBe(1);
    expect(parsed?.maxScore).toBe(1);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("Completed");
    expect(parsed?.grid).toEqual(["🧲 Poem completed"]);
    expect(parsed?.metadata).toEqual({});
    expect(parsed?.notation).toBe("fr1");

    const decoded = fridgleGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "Completed",
      grid: ["🧲 Poem completed"],
      metadata: {},
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = fridgleGame.parse(native);
    expect(reparsed?.notation).toBe(parsed?.notation);
    expect(reparsed?.puzzleTitle).toBe("quiet silver rain");
  });

  it("parses markdown share with hard tag and roundtrips", () => {
    const sample = `“midnight kitchen light
waits beside warm buttered toast”

— [fridgle 96](https://fridgle.net/p/xyz) (hard, limit 10)`;

    const parsed = fridgleGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.puzzleNumber).toBe(96);
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.summaryLabel).toBe("Completed (hard)");
    expect(parsed?.grid).toEqual(["🧲 Poem completed (hard)"]);
    expect(parsed?.metadata).toEqual({ hard: true });
    expect(parsed?.notation).toBe("fr1h");

    const native = formatNativeShareText(parsed!);
    expect(fridgleGame.parse(native)?.notation).toBe("fr1h");
  });

  it("rejects debug poems, missing bodies, invalid day numbers, and malformed notations", () => {
    expect(
      fridgleGame.parse(`“test poem”\n\n— #fridgle 96 (debug)\nhttps://fridgle.net`),
    ).toBeNull();
    expect(
      fridgleGame.parse(`— #fridgle 96\nhttps://fridgle.net`),
    ).toBeNull();
    expect(
      fridgleGame.parse(`“secret”\n\n— #fridgle 0\nhttps://fridgle.net`),
    ).toBeNull();
    expect(fridgleGame.decodeNotation("fr2")).toBeNull();
    expect(fridgleGame.decodeNotation("fr1", 2)).toBeNull();
  });
});
