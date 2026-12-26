import { describe, expect, it } from "vitest";

import { messages } from "../src/i18n";
import { outcomeFace, remoteFace, timedFace } from "../src/play/stamp-face";
import { termoOutcome } from "../src/play/termo-outcome";

const { conclusion, games } = messages;

describe("what the round stamp says", () => {
  it("T-PLAY-S1420: a timed game says its time and its hints", () => {
    expect(timedFace("sudoku", { elapsedMs: 252_000, hintsUsed: 1 })).toEqual({
      label: "Concluído",
      value: "04:12",
      hints: "com 1 dica",
      spoken: "Sudoku concluído em 04:12, com 1 dica",
    });
  });

  it("T-PLAY-S1421: an outcome says its own words, and only a loss is marked lost", () => {
    expect(outcomeFace(termoOutcome(3))).toMatchObject({
      value: "3/6",
      lost: false,
    });
    expect(outcomeFace(games.minesweeper.conclusion.played)).toEqual({
      label: "Jogado",
      value: "Bum!",
      spoken: "Campo Minado jogado: uma mina explodiu.",
      lost: true,
    });
  });

  it.each([
    [{ status: "completed", elapsedMs: 252_000, hintsUsed: 0 }, "sem dicas"],
    [{ status: "completed", elapsedMs: 252_000 }, undefined],
  ] as const)(
    "T-PLAY-S1422: a timed game done elsewhere never makes up its hints (%#)",
    (claim, hints) => {
      const face = remoteFace("sudoku", claim, null);
      expect(face.value).toBe("04:12");
      expect(face.hints).toBe(hints);
    },
  );

  it("T-PLAY-S1423: with no numbers the stamp is bare, and a lost field says so", () => {
    expect(remoteFace("sudoku", { status: "completed" }, 3)).toEqual({
      label: "Concluído",
      spoken: conclusion.remote.stampBareAria("Sudoku"),
    });
    expect(remoteFace("minesweeper", { status: "played" }, null)).toEqual(
      outcomeFace(games.minesweeper.conclusion.played),
    );
  });

  it("T-PLAY-S1424: a Termo done elsewhere says its tries, its loss, or nothing it does not know", () => {
    const won = { status: "completed" } as const;
    expect(remoteFace("termo", won, 3)).toEqual(outcomeFace(termoOutcome(3)));
    expect(remoteFace("termo", won, null)).toEqual({
      label: "Concluído",
      spoken: conclusion.remote.stampBareAria("Termo"),
    });
    expect(remoteFace("termo", { status: "played" }, 3)).toEqual(
      outcomeFace(termoOutcome(null)),
    );
  });
});
