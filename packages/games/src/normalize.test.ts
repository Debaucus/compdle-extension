import { describe, expect, it } from "vitest";
import {
  normalizeShareText,
  parseDateFromText,
  parseFormattedFloat,
  parseFormattedInt,
} from "./normalize.js";

describe("locale normalization helpers", () => {
  it("parses integers with international thousands separators", () => {
    expect(parseFormattedInt("2015")).toBe(2015);
    expect(parseFormattedInt("2,015")).toBe(2015);
    expect(parseFormattedInt("2 015")).toBe(2015);
    expect(parseFormattedInt("2\u00a0015")).toBe(2015);
    expect(parseFormattedInt("2\u202f015")).toBe(2015);
    expect(parseFormattedInt("2.015")).toBe(2015);
    expect(parseFormattedInt("2'015")).toBe(2015);
    expect(parseFormattedInt("2’015")).toBe(2015);
    expect(parseFormattedInt("1 234 567")).toBe(1234567);
  });

  it("parses decimal numbers with locale thousands and decimal separators", () => {
    expect(parseFormattedFloat("1,234.56")).toBe(1234.56);
    expect(parseFormattedFloat("1.234,56")).toBe(1234.56);
    expect(parseFormattedFloat("1 234,56")).toBe(1234.56);
    expect(parseFormattedFloat("1'234.5")).toBe(1234.5);
    expect(parseFormattedFloat("1,25")).toBe(1.25);
    expect(parseFormattedFloat("1,234")).toBe(1234);
    expect(parseFormattedFloat("1.234.567")).toBe(1234567);
    expect(parseFormattedFloat("1.250")).toBe(1.25);
  });

  it("normalizes NFC composition, Unicode spaces, fullwidth alphanumerics, and localized digits", () => {
    expect(normalizeShareText("fe\u0301vrier")).toBe("février");
    expect(normalizeShareText("Wordle\u00a02\u202f015\u20094/6")).toBe(
      "Wordle 2 015 4/6",
    );
    expect(normalizeShareText("Ｗｏｒｄｌｅ ２０１５ ４/６")).toBe(
      "Wordle 2015 4/6",
    );
    expect(normalizeShareText("Wordle ٢٠١٥ 4/6")).toBe("Wordle 2015 4/6");
    expect(normalizeShareText("Wordle ۲۰۱۵ 4/6")).toBe("Wordle 2015 4/6");
    expect(normalizeShareText("Wordle २०१५ 4/6")).toBe("Wordle 2015 4/6");
    expect(normalizeShareText("Wordle ২০১৫ 4/6")).toBe("Wordle 2015 4/6");
    expect(normalizeShareText("Wordle ๒๐๑๕ 4/6")).toBe("Wordle 2015 4/6");
    expect(normalizeShareText("1٬234٫5")).toBe("1,234.5");
    expect(normalizeShareText("1，234．5")).toBe("1,234.5");
    expect(
      normalizeShareText("\u200e\u061c\u2066Wordle 2015 4/6\u2069\u200f"),
    ).toBe("Wordle 2015 4/6");
  });

  it("parses international date formats and localized month names across all 21 languages", () => {
    expect(parseDateFromText("2026-12-25")).toBe("2026-12-25");
    expect(parseDateFromText("12/25/2026")).toBe("2026-12-25");
    expect(parseDateFromText("25/12/2026")).toBe("2026-12-25");
    expect(parseDateFromText("25.12.2026")).toBe("2026-12-25");
    expect(parseDateFromText("25 December 2026")).toBe("2026-12-25");
    expect(parseDateFromText("25 décembre 2026")).toBe("2026-12-25");
    expect(parseDateFromText("25 de diciembre 2026")).toBe("2026-12-25");
    expect(parseDateFromText("18. März 2026")).toBe("2026-03-18");
    expect(parseDateFromText("18 fe\u0301vrier 2026".normalize("NFC"))).toBe(
      "2026-02-18",
    );
    expect(parseDateFromText("18 maggio 2026")).toBe("2026-05-18");
    expect(parseDateFromText("18 outubro 2026")).toBe("2026-10-18");
    expect(parseDateFromText("25 grudnia 2026")).toBe("2026-12-25");
    expect(parseDateFromText("25 декабря 2026 г.")).toBe("2026-12-25");
    expect(parseDateFromText("25 грудня 2026 р.")).toBe("2026-12-25");
    expect(parseDateFromText("25 ديسمبر 2026")).toBe("2026-12-25");
    expect(parseDateFromText("25 दिसंबर 2026")).toBe("2026-12-25");
    expect(parseDateFromText("25 ডিসেম্বর 2026")).toBe("2026-12-25");
    expect(parseDateFromText("2026年12月25日")).toBe("2026-12-25");
    expect(parseDateFromText("2026년 12월 25일")).toBe("2026-12-25");
    expect(parseDateFromText("25 Aralık 2026")).toBe("2026-12-25");
    expect(parseDateFromText("25 Desember 2026")).toBe("2026-12-25");
    expect(parseDateFromText("25 tháng 12, 2026")).toBe("2026-12-25");
    expect(parseDateFromText("25 ธันวาคม 2026")).toBe("2026-12-25");
  });
});
