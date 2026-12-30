import { describe, expect, it } from "vitest";

import {
  formatLongDate,
  formatTitleDate,
  formatWeekday,
  joinList,
} from "../src/i18n/format";

describe("joinList", () => {
  it("T-PLAY-S6: reads as Intl.ListFormat does in pt-BR, without needing it", () => {
    const words = ["Termo", "Cruzadinha", "Sudoku", "Rainhas"];
    const native = new Intl.ListFormat("pt-BR", { type: "conjunction" });

    for (let length = 0; length <= words.length; length += 1) {
      const items = words.slice(0, length);
      expect(joinList(items)).toBe(native.format(items));
    }
    expect(joinList(words)).toBe("Termo, Cruzadinha, Sudoku e Rainhas");
  });
});

describe("formatWeekday", () => {
  it("T-PLAY-S1320: with the long date it reads as the site's old line, for a year of dates", () => {
    const full = new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "full",
      timeZone: "America/Sao_Paulo",
    });
    const start = Date.parse("2027-01-01T12:00:00Z");

    for (let day = 0; day < 366; day += 1) {
      const now = new Date(start + day * 86_400_000);
      const isoDate = now.toISOString().slice(0, 10);
      expect(`${formatWeekday(isoDate)}, ${formatLongDate(isoDate)}`).toBe(
        full.format(now),
      );
    }
    expect(formatWeekday("2026-12-25")).toBe("sexta-feira");
  });
});

describe("formatTitleDate (T-PLAY-S1641)", () => {
  it("glues the year to the word before it, so it never wraps alone", () => {
    expect(formatTitleDate("2026-12-29")).toBe("29 de dezembro de\u00a02026");
    expect(formatTitleDate("2026-03-01")).toBe("1 de março de\u00a02026");
  });
});
