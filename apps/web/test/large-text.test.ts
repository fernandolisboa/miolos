import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { bodyOf, decl, ruleIndex, stylesheet } from "./css-source";

const web = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const SHEETS = ["app", "src"].flatMap((root) =>
  readdirSync(path.join(web, root), { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".css"))
    .map((file) => `${root}/${file}`),
);

// see ADR-0202: boards, keys, the (i), thumbnails and chart ticks
const PX_TEXT = [
  "app/estatisticas/page.module.css .bucketLabel",
  "src/binairo/binairo-screen.module.css .cell",
  "src/binairo/binairo-screen.module.css .controlDigit",
  "src/colored-nonogram/colored-board.module.css .chip",
  "src/crossword/crossword-board.module.css .cell",
  "src/crossword/crossword-board.module.css .number",
  "src/crossword/crossword-board.module.css .size7 .cell",
  "src/crossword/crossword-board.module.css .size7 .number",
  "src/crossword/crossword-keyboard.module.css .key",
  "src/free-play/termo-variants.module.css button.splitKey",
  "src/hub/game-thumbnail.module.css .letter, .numeral",
  "src/minesweeper/minefield.module.css .cell",
  "src/nonogram/nonogram-board.module.css .clueNumber",
  "src/play/conclusion-view.module.css .bucketLabel",
  "src/play/info-tip.module.css .button",
  "src/sudoku/sudoku-board.module.css .cell",
  "src/sudoku/sudoku-board.module.css .keypadDigit",
  "src/sudoku/sudoku-board.module.css .keypadDigit:nth-child(n)",
  "src/sudoku/sudoku-board.module.css .keypadMark",
  "src/sudoku/sudoku-board.module.css .keypadTool",
  "src/sudoku/sudoku-board.module.css .notes",
  "src/termo/termo-board.module.css .key",
  "src/termo/termo-board.module.css .tile",
];

function pixelText(file: string): string[] {
  const found: string[] = [];
  const open: string[] = [];
  let text = "";
  for (const char of stylesheet(file)) {
    if (char !== "{" && char !== "}" && char !== ";") {
      text += char;
      continue;
    }
    if (char === "{") {
      open.push(text.trim().replace(/\s+/g, " "));
    } else {
      const [property = "", value = ""] = text.split(/:(.*)/s);
      if (
        /^(font|font-size|line-height)$/.test(property.trim()) &&
        /\d(\.\d+)?px/.test(value)
      ) {
        found.push(`${file} ${open.at(-1) ?? ""}`);
      }
      if (char === "}") {
        open.pop();
      }
    }
    text = "";
  }
  return found;
}

describe("reading text follows the reader's size (T-WEB-S2671)", () => {
  it("leaves px only on boards, keys and the other drawings", () => {
    const found = new Set(SHEETS.flatMap(pixelText));
    expect([...found].sort()).toEqual([...PX_TEXT].sort());
  });

  it("folds on the reader's text size, never on pixels", () => {
    const pixelFolds = SHEETS.flatMap((file) =>
      [...stylesheet(file).matchAll(/@media[^{]*\dpx[^{]*\{/g)].map(
        ([prelude]) => `${file} ${prelude}`,
      ),
    );
    expect(pixelFolds).toEqual([]);
  });
});

const FOLD = "@media (max-width: 19.5em)";

const fold = (file: string) => bodyOf(stylesheet(file), FOLD);

describe("large text on a phone gets one column and more lines (T-WEB-S2672)", () => {
  it("puts the hub's cards and doors in one column", () => {
    expect(
      decl(
        bodyOf(fold("src/hub/card-row.module.css"), ".row"),
        "grid-template-columns",
      ),
    ).toBe("minmax(0, 1fr)");
    expect(
      decl(
        bodyOf(fold("app/page.module.css"), ".doors"),
        "grid-template-columns",
      ),
    ).toBe("minmax(0, 1fr)");
  });

  it("gives the clue bar its own row of four lines, with Pistas below", () => {
    const board = fold("src/crossword/crossword-board.module.css");
    expect(decl(bodyOf(board, ".rowSlot"), "flex-direction")).toBe("column");
    const clues = fold("src/crossword/clues.module.css");
    const bar = bodyOf(clues, ".activeBar");
    expect(decl(bar, "height")).toBe(
      "calc(4 * 1.3em + 2 * var(--space-2) + 3px)",
    );
    expect(decl(bar, "flex")).toBe("none");
    expect(decl(bodyOf(clues, ".activeText"), "-webkit-line-clamp")).toBe("4");
  });

  it("caps the clue row and the lists by the text, the keys by the screen", () => {
    const css = stylesheet("src/crossword/crossword-board.module.css");
    expect(decl(bodyOf(css, ".pageCrossword"), "--crossword-text-col")).toBe(
      "34.5rem",
    );
    expect(
      decl(
        bodyOf(bodyOf(css, "@media (max-width: 48em)"), ".pageCrossword"),
        "--crossword-text-col",
      ),
    ).toBe("21.875rem");
    expect(css).toMatch(
      /\.rowSlot,\s*\.listsSlot\s*\{[^}]*width: min\(100%, var\(--crossword-text-col\)\)/,
    );
    expect(css).toMatch(
      /\.keysSlot\s*\{[^}]*width: min\(100%, var\(--crossword-col\)\)/,
    );
  });

  it("grows the full-grid slot with its line, and to two lines in the fold", () => {
    const shared = stylesheet("src/play/screen.module.css");
    const oneColumn = bodyOf(shared, "@media (max-width: 63.9375em)");
    expect(decl(bodyOf(oneColumn, ".fullSlot"), "height")).toBe(
      "calc(1.25rem - var(--space-3))",
    );
    const narrow = bodyOf(shared, FOLD);
    expect(decl(bodyOf(narrow, ".fullSlot"), "height")).toBe(
      "calc(2.5rem - var(--space-3))",
    );
    expect(decl(bodyOf(narrow, ".fullLine"), "white-space")).toBe("normal");
    expect(ruleIndex(shared, FOLD)).toBeGreaterThan(
      ruleIndex(shared, "@media (max-width: 22.4375em)"),
    );
  });

  it("reserves Termo's notice by the text and puts the retry below it", () => {
    const daily = stylesheet("src/termo/termo-board.module.css");
    expect(decl(bodyOf(daily, ".pageTermo"), "--notice-min")).toBe("2.25rem");
    expect(
      decl(bodyOf(bodyOf(daily, FOLD), ".noticeRow"), "flex-direction"),
    ).toBe("column");
    const variants = stylesheet("src/free-play/termo-variants.module.css");
    expect(
      decl(
        bodyOf(bodyOf(variants, "@media (max-width: 48em)"), ".page.quarteto"),
        "--notice-min",
      ),
    ).toBe("1.75rem");
  });
});

describe("a popover taller than the screen scrolls (T-WEB-S2680)", () => {
  it.each([
    ["src/play/screen.module.css", ".rules:popover-open"],
    ["src/free-play/variant-menu.module.css", ".menu"],
  ])("%s %s", (file, selector) => {
    const body = bodyOf(stylesheet(file), selector);
    expect(decl(body, "max-height")).toBe("calc(100svh - 2 * var(--space-3))");
    expect(decl(body, "overflow")).toBe("auto");
  });
});
