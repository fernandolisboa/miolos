import { describe, expect, it } from "vitest";

import { joinList } from "../src/i18n/format";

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
