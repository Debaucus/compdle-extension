import { describe, expect, it } from "vitest";
import { timeguessrGame } from "./index.js";

describe("timeguessrGame parser", () => {
  it("parses the real TimeGuessr share format with round breakdowns", () => {
    const sample = `TimeGuessr #1269 — 45,746/50,000
1️⃣ 🏆9,952 · 📅 0y · 🌍 2.1mi
2️⃣ 🏆9,200 · 📅 5y · 🌍 3.0mi
3️⃣ 🏆6,755 · 📅 14y · 🌍 52.1mi
4️⃣ 🏆9,951 · 📅 1y · 🌍 1841ft
5️⃣ 🏆9,888 · 📅 0y · 🌍 8.2mi
https://timeguessr.com`;

    const parsed = timeguessrGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("timeguessr");
    expect(parsed?.puzzleNumber).toBe(1269);
    expect(parsed?.puzzleDate).toBe("2026-11-20");
    expect(parsed?.score).toBe(45746);
    expect(parsed?.maxScore).toBe(50000);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("45,746/50,000");
    expect(parsed?.metadata).toEqual({ points: 45746 });
    expect(parsed?.notation).toBe(
      "45746:9952-0y-2.1mi/9200-5y-3.0mi/6755-14y-52.1mi/9951-1y-1841ft/9888-0y-8.2mi",
    );
    expect(parsed?.grid).toEqual([
      "1️⃣ 🏆9,952 · 📅 0y · 🌍 2.1mi",
      "2️⃣ 🏆9,200 · 📅 5y · 🌍 3.0mi",
      "3️⃣ 🏆6,755 · 📅 14y · 🌍 52.1mi",
      "4️⃣ 🏆9,951 · 📅 1y · 🌍 1841ft",
      "5️⃣ 🏆9,888 · 📅 0y · 🌍 8.2mi",
    ]);

    const decoded = timeguessrGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "45,746/50,000",
      grid: parsed?.grid,
      metadata: { points: 45746 },
    });
  });

  it("supports metric distance units (km, m, yd) in round rows", () => {
    const sample = `TimeGuessr #1269 — 41,200/50,000
1️⃣ 🏆10,000 · 📅 0y · 🌍 12m
2️⃣ 🏆8,500 · 📅 2y · 🌍 14.3km
3️⃣ 🏆7,200 · 📅 9y · 🌍 120yd
4️⃣ 🏆8,000 · 📅 4y · 🌍 1,250m
5️⃣ 🏆7,500 · 📅 6y · 🌍 45.0km`;

    const parsed = timeguessrGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.notation).toBe(
      "41200:10000-0y-12m/8500-2y-14.3km/7200-9y-120yd/8000-4y-1250m/7500-6y-45.0km",
    );
    expect(timeguessrGame.decodeNotation(parsed!.notation)?.grid).toEqual([
      "1️⃣ 🏆10,000 · 📅 0y · 🌍 12m",
      "2️⃣ 🏆8,500 · 📅 2y · 🌍 14.3km",
      "3️⃣ 🏆7,200 · 📅 9y · 🌍 120yd",
      "4️⃣ 🏆8,000 · 📅 4y · 🌍 1250m",
      "5️⃣ 🏆7,500 · 📅 6y · 🌍 45.0km",
    ]);
  });

  it("retains backward compatibility with legacy emoji-tile TimeGuessr shares", () => {
    const sample = `TimeGuessr #1253 42,350/50,000
🌎🟩🟨 📅🟩🟩
🌎🟩🟩 📅🟩🟨
🌎🟨⬛ 📅🟩🟩
🌎🟩🟩 📅🟩🟩
🌎🟩🟨 📅🟨⬛
https://timeguessr.com`;

    const parsed = timeguessrGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.gameSlug).toBe("timeguessr");
    expect(parsed?.puzzleNumber).toBe(1253);
    expect(parsed?.puzzleDate).toBe("2026-11-04");
    expect(parsed?.score).toBe(42350);
    expect(parsed?.maxScore).toBe(50000);
    expect(parsed?.won).toBe(true);
    expect(parsed?.summaryLabel).toBe("42,350/50,000");
    expect(parsed?.metadata).toEqual({ points: 42350 });
    expect(parsed?.notation).toBe("42350:GY-GG/GG-GY/YB-GG/GG-GG/GY-YB");
    expect(parsed?.grid).toEqual([
      "🌎🟩🟨 📅🟩🟩",
      "🌎🟩🟩 📅🟩🟨",
      "🌎🟨⬛ 📅🟩🟩",
      "🌎🟩🟩 📅🟩🟩",
      "🌎🟩🟨 📅🟨⬛",
    ]);

    const decoded = timeguessrGame.decodeNotation(parsed!.notation);
    expect(decoded).toEqual({
      summaryLabel: "42,350/50,000",
      grid: parsed?.grid,
      metadata: { points: 42350 },
    });
  });

  it("parses a perfect 50,000 legacy TimeGuessr share with 3-tile round indicators", () => {
    const sample = `TimeGuessr #1253 50,000/50,000
🌎🟩🟩🟩 📅🟩🟩🟩
🌎🟩🟩🟩 📅🟩🟩🟩
🌎🟩🟩🟩 📅🟩🟩🟩
🌎🟩🟩🟩 📅🟩🟩🟩
🌎🟩🟩🟩 📅🟩🟩🟩`;

    const parsed = timeguessrGame.parse(sample);
    expect(parsed).not.toBeNull();
    expect(parsed?.score).toBe(50000);
    expect(parsed?.summaryLabel).toBe("50,000/50,000");
    expect(parsed?.notation).toBe(
      "50000:GGG-GGG/GGG-GGG/GGG-GGG/GGG-GGG/GGG-GGG",
    );
  });

  it("returns null for unrelated text or malformed notations", () => {
    expect(timeguessrGame.parse("Wordle 1,245 3/6\n\n🟩🟩🟩🟩🟩")).toBeNull();
    expect(
      timeguessrGame.parse("TimeGuessr #1269 — 45,746/50,000"),
    ).toBeNull();
    expect(timeguessrGame.decodeNotation("60000:GG-GG")).toBeNull();
    expect(timeguessrGame.decodeNotation("45746:12000-0y-2.1mi")).toBeNull();
    expect(timeguessrGame.decodeNotation("45746:9952-0y-2.1lightyears")).toBeNull();
    expect(timeguessrGame.decodeNotation("42350:ZZ-GG")).toBeNull();
    expect(timeguessrGame.decodeNotation("42350:GY-GG", 2)).toBeNull();
  });
});
