import { describe, expect, it } from "vitest";

import { bodyOf, decl, stylesheet } from "./css-source";

const BOARD = stylesheet("src/crossword/crossword-board.module.css");
const KEYS = stylesheet("src/crossword/crossword-keyboard.module.css");
const TERMO = stylesheet("src/termo/termo-board.module.css");
const CLUES = stylesheet("src/crossword/clues.module.css");
const NARROW = "@media (max-width: 48em)";

const face = (css: string, prelude: string) =>
  ["font-family", "font-weight", "font-size", "box-shadow"].map((property) =>
    decl(bodyOf(css, prelude), property),
  );

const narrow = (css: string) =>
  bodyOf(css.slice(css.lastIndexOf(NARROW)), NARROW);

const shadow = (css: string, prelude: string) =>
  decl(bodyOf(css, prelude), "box-shadow");

describe("the Cruzadinha's keys wear Termo's face (T-WEB-S2482)", () => {
  it("has the same type and shadow on a wide screen", () => {
    const termo = face(TERMO, ".key");
    expect(termo).not.toContain(undefined);
    expect(face(KEYS, ".key")).toEqual(termo);
  });

  it("has the same size and shadow on a narrow one", () => {
    const size = decl(bodyOf(narrow(TERMO), ".key"), "font-size");
    expect(size).toBeDefined();
    expect(decl(bodyOf(narrow(KEYS), ".key"), "font-size")).toBe(size);
    expect(shadow(narrow(KEYS), ".key")).toBe(
      shadow(narrow(TERMO), ".key:not(.keyAbsent)"),
    );
    expect(shadow(narrow(KEYS), ".key:active")).toBe(
      shadow(narrow(TERMO), ".key:not(.keyAbsent):active"),
    );
  });
});

describe("the Cruzadinha's board and clue bar (T-WEB-S2483)", () => {
  it("paints a block with its own token, not the ink", () => {
    const block = bodyOf(BOARD, ".cellBlock");
    expect(decl(block, "background")).toBe("var(--cell-block)");
    expect(decl(block, "border-color")).toBe("var(--cell-block)");
  });

  it("lowers the letter only where the board is small", () => {
    expect(decl(bodyOf(BOARD, ".cell"), "padding-top")).toBe(
      "clamp(0px, calc((300px - var(--board-side)) * 0.07), 7px)",
    );
    expect(decl(bodyOf(BOARD, ".size7 .cell"), "padding-top")).toBe("0");
  });

  it("keeps the 7×7 letter clear of its number", () => {
    // bodyOf and decl read the first match and CSS applies the last, so the
    // whole list is pinned: an override anywhere in the sheet must show.
    const rules = [...BOARD.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map(([, prelude = "", body = ""]) => ({
        prelude: prelude.trim(),
        properties: body
          .split(";")
          .map((line) => line.split(":")[0]?.trim())
          .filter(Boolean)
          .join(" "),
      }))
      .filter(({ prelude }) => /\.(size7|number)\b/.test(prelude));
    expect(rules).toEqual([
      {
        prelude: ".size7 .cell",
        properties:
          "align-items padding-top padding-bottom line-height font-size",
      },
      { prelude: ".size7 .number", properties: "font-size" },
      { prelude: ".number::before", properties: "content" },
      {
        prelude: ".number",
        properties: "position top left font-family font-size font-weight color",
      },
      { prelude: ".cellSelected .number", properties: "color" },
    ]);

    const cell = bodyOf(BOARD, ".size7 .cell");
    expect(decl(cell, "align-items")).toBe("flex-end");
    expect(decl(cell, "padding-bottom")).toBe("0");
    expect(decl(cell, "line-height")).toBe("1");
    expect(decl(cell, "font-size")).toBe(
      "clamp(14px, calc(var(--board-side) * 0.064), 23px)",
    );
    const number = bodyOf(BOARD, ".number");
    expect(decl(number, "position")).toBe("absolute");
    expect(decl(number, "top")).toBe("1px");
    expect(decl(number, "left")).toBe("3px");
    expect(decl(bodyOf(BOARD, ".size7 .number"), "font-size")).toBe("9px");
  });

  it("centres the active clue in its box", () => {
    const bar = bodyOf(CLUES, ".activeBar");
    expect(decl(bar, "justify-content")).toBe("center");
  });
});
