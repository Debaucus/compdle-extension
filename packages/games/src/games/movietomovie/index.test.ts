import { describe, expect, it } from "vitest";
import { formatNativeShareText } from "../../nativeShare.js";
import { movietomovieGame } from "./index.js";

describe("movietomovieGame parser", () => {
  it("parses a live Movie to Movie Challenge share with fallbackDate", () => {
    const sample = `Movie to Movie Challenge
Deadpool (2016) ➡ Pulp Fiction (1994)
🎬🧑🎬🧑🎬
https://movietomovie.com/play/293660/680`;

    const parsed = movietomovieGame.parse(sample, {
      fallbackDate: "2026-11-18",
    });
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("movietomovie");
    expect(parsed?.puzzleDate).toBe("2026-11-18");
    expect(parsed?.puzzleNumber).toBe(1417);
    expect(parsed?.puzzleTitle).toBe("Deadpool (2016) ➡ Pulp Fiction (1994)");
    expect(parsed?.score).toBe(2);
    expect(parsed?.maxScore).toBe(10);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("2 hops");
    expect(parsed?.grid).toEqual(["🎬🧑🎬🧑🎬"]);
    expect(parsed?.metadata).toEqual({ hops: 2 });
    expect(parsed?.notation).toBe("h2");

    const decoded = movietomovieGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "2 hops",
      grid: ["🎬🧑🎬🧑🎬"],
      metadata: { hops: 2 },
    });

    const native = formatNativeShareText(parsed!);
    const reparsed = movietomovieGame.parse(native, {
      fallbackDate: "2026-11-18",
    });
    expect(reparsed?.notation).toBe(parsed?.notation);
    expect(reparsed?.puzzleTitle).toBe(parsed?.puzzleTitle);
  });

  it("handles 1-hop chains, missing URL, and multi-hop chains", () => {
    const oneHop = `Movie to Movie Challenge
Barbie (2023) ➡ Oppenheimer (2023)
🎬🧑🎬`;
    const parsedOne = movietomovieGame.parse(oneHop, {
      fallbackDate: "2026-11-18",
    });
    expect(parsedOne?.score).toBe(1);
    expect(parsedOne?.summaryLabel).toBe("1 hop");
    expect(parsedOne?.notation).toBe("h1");

    const fiveHops = `Movie to Movie Challenge
🎬🧑🎬🧑🎬🧑🎬🧑🎬🧑🎬
https://movietomovie.com/play/1/2`;
    const parsedFive = movietomovieGame.parse(fiveHops, {
      fallbackDate: "2026-11-18",
    });
    expect(parsedFive?.score).toBe(5);
    expect(parsedFive?.summaryLabel).toBe("5 hops");
    expect(parsedFive?.puzzleTitle).toBeUndefined();
  });

  it("rejects unrelated text and malformed notations", () => {
    expect(
      movietomovieGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩"),
    ).toBeNull();
    expect(
      movietomovieGame.parse("Movie to Movie Challenge\nDeadpool ➡ Pulp Fiction"),
    ).toBeNull();
    expect(movietomovieGame.decodeNotation("h0")).toBeNull();
    expect(movietomovieGame.decodeNotation("h51")).toBeNull();
    expect(movietomovieGame.decodeNotation("h2", 2)).toBeNull();
  });
});
