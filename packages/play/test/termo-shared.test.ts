import { describe, expect, it, vi } from "vitest";

import { termoVariantChoice } from "../src/free-play/termo-variant-choice";
import { splitKeyAria } from "../src/free-play/use-termo-variant";
import { pressTermoKey, termoKeyAria } from "../src/termo/key-rows";
import { rowAria, rowLetter } from "../src/termo/row-view";
import type { TermoJudgedRow } from "../src/termo/types";

const JUDGED: TermoJudgedRow = {
  guess: "praga",
  tiles: ["correct", "present", "absent", "absent", "correct"],
};

describe("a Termo key's spoken name (T-PLAY-S1283)", () => {
  it.each([
    ["enter", "enviar a tentativa"],
    ["erase", "apagar a letra"],
    ["a", "letra a"],
    ["p", "letra p: certa"],
    ["z", "letra z: fora"],
  ])("names %s", (id, name) => {
    expect(termoKeyAria(id, { p: "correct", z: "absent" })).toBe(name);
  });
});

describe("a Termo key press (T-PLAY-S1284)", () => {
  it("goes to enter, to erase or to the letter, and to nothing else", () => {
    const handlers = { onLetter: vi.fn(), onEnter: vi.fn(), onErase: vi.fn() };

    for (const id of ["enter", "erase", "q"]) {
      pressTermoKey(id, handlers);
    }

    expect(handlers.onEnter.mock.calls).toEqual([[]]);
    expect(handlers.onErase.mock.calls).toEqual([[]]);
    expect(handlers.onLetter.mock.calls).toEqual([["q"]]);
  });
});

describe("a Termo row's name and letters (T-PLAY-S1285)", () => {
  const at = { row: 1, maxGuesses: 6 };

  it("reads a judged row with its verdict, over a held word", () => {
    expect(rowAria({ ...at, judged: JUDGED, held: "cerca" })).toBe(
      "tentativa 2 de 6: p certa, r na palavra, a fora, g fora, a certa",
    );
    expect(rowLetter(JUDGED, "cerca", 0)).toBe("p");
  });

  it("reads a held word, then an empty row", () => {
    expect(rowAria({ ...at, judged: undefined, held: "cerca" })).toBe(
      "tentativa 2 de 6: c, e, r, c, a, aguardando resposta",
    );
    expect(rowAria({ ...at, judged: undefined, held: null })).toBe(
      "tentativa 2 de 6, vazia",
    );
    expect(rowLetter(undefined, "cerca", 3)).toBe("c");
    expect(rowLetter(undefined, null, 3)).toBe("");
  });
});

describe("a split key's spoken name (T-PLAY-S1286)", () => {
  it("says each board's mark for a letter and the plain command otherwise", () => {
    expect(splitKeyAria("a", ["present", null, "absent"])).toBe(
      "letra a: 1ª palavra, na palavra; 3ª palavra, fora",
    );
    expect(splitKeyAria("a", [null, undefined])).toBe("letra a");
    expect(splitKeyAria("enter", ["present", null])).toBe("enviar a tentativa");
    expect(splitKeyAria("erase", ["present", null])).toBe("apagar a letra");
  });
});

describe("the Termo variant choice (T-PLAY-S1287)", () => {
  it("offers the three variants and passes back the one picked", () => {
    const onSelect = vi.fn();
    const choice = termoVariantChoice("dueto", onSelect);

    expect(choice.options.map((option) => option.key)).toEqual([
      "classico",
      "dueto",
      "quarteto",
    ]);
    expect(choice.selected).toBe("dueto");
    choice.onSelect("quarteto");
    choice.onSelect("outra");
    expect(onSelect.mock.calls).toEqual([["quarteto"]]);
  });
});
