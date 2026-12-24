import { describe, expect, it } from "vitest";

import {
  initTermoVariant,
  splitKey,
  termoVariantReducer,
  variantBoards,
  type TermoVariantAction,
} from "../src/free-play/use-termo-variant";

const guessed = (...words: readonly string[]) =>
  words
    .flatMap((word): readonly TermoVariantAction[] => [
      ...[...word].map((letter) => ({ type: "type", letter }) as const),
      { type: "submit" },
      { type: "judged" },
    ])
    .reduce(termoVariantReducer, initTermoVariant(["praga", "cerca"], 7));

const rowsOf = (state: Parameters<typeof variantBoards>[0]) =>
  variantBoards(state).map(({ activeRow, heldRow, editable }) => ({
    activeRow,
    heldRow,
    editable,
  }));

describe("the split key of Dueto and Quarteto", () => {
  it("T-PLAY-S753: carries one mark per board, none for a found word, and is struck once every open board lacks the letter", () => {
    const absent = { z: "absent" } as const;
    const present = { z: "present" } as const;

    expect({
      untried: splitKey("z", [{}, {}]),
      half: splitKey("z", [absent, present]),
      struck: splitKey("z", [absent, absent]),
      foundElsewhere: splitKey("z", [null, absent]),
      allFound: splitKey("z", [null, null]),
      command: splitKey("enter", [absent, absent]),
    }).toEqual({
      untried: { marks: [undefined, undefined], struck: false },
      half: { marks: ["absent", "present"], struck: false },
      struck: { marks: ["absent", "absent"], struck: true },
      foundElsewhere: { marks: [null, "absent"], struck: true },
      allFound: { marks: [null, null], struck: false },
      command: { marks: [undefined, undefined], struck: false },
    });
  });
});

describe("the boards of Dueto and Quarteto", () => {
  it("T-PLAY-S754a: each board draws its own verdicts, up to the guess that found its word", () => {
    expect(
      variantBoards(guessed("festa", "praga")).map((board) => board.guesses),
    ).toEqual([
      [
        {
          guess: "festa",
          tiles: ["absent", "absent", "absent", "absent", "correct"],
        },
        {
          guess: "praga",
          tiles: ["correct", "correct", "correct", "correct", "correct"],
        },
      ],
      [
        {
          guess: "festa",
          tiles: ["absent", "correct", "absent", "absent", "correct"],
        },
        {
          guess: "praga",
          tiles: ["absent", "present", "absent", "absent", "correct"],
        },
      ],
    ]);
    expect(
      variantBoards(guessed("praga", "festa")).map((board) =>
        board.guesses.map((row) => row.guess),
      ),
    ).toEqual([["praga"], ["praga", "festa"]]);
  });

  it("T-PLAY-S754: the draft shows on every open board and is edited on the first; a found board takes no more rows; a sent word is held on the open ones", () => {
    const open = guessed("festa");
    const found = guessed("festa", "praga");
    const sent = [..."gente"]
      .map((letter): TermoVariantAction => ({ type: "type", letter }))
      .concat({ type: "submit" })
      .reduce(termoVariantReducer, found);

    expect([rowsOf(open), rowsOf(found), rowsOf(sent)]).toEqual([
      [
        { activeRow: 1, heldRow: null, editable: true },
        { activeRow: 1, heldRow: null, editable: false },
      ],
      [
        { activeRow: null, heldRow: null, editable: false },
        { activeRow: 2, heldRow: null, editable: true },
      ],
      [
        { activeRow: null, heldRow: null, editable: false },
        { activeRow: 2, heldRow: 2, editable: true },
      ],
    ]);
  });
});
