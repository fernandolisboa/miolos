import { drawFreeTermoWords } from "@miolos/games/termo-free";
import { useFreeTermoBoard } from "@miolos/play/free-play/use-free-termo";
import { act, renderHook } from "@testing-library/react";
import { useLayoutEffect } from "react";
import { describe, expect, it } from "vitest";

const [WORD = ""] = drawFreeTermoWords(20_261_015, 1);
const WORDS = ["abaco", "banho"];

function watch() {
  const commits: {
    readonly pending: string | null;
    readonly heldRow: number | null;
    readonly used: number;
  }[] = [];
  const { result } = renderHook(() => {
    const play = useFreeTermoBoard(WORD);
    useLayoutEffect(() => {
      const { state, heldRow, used } = play;
      commits.push({ pending: state.pending, heldRow, used });
    });
    return play;
  });
  return { result, commits };
}

describe("the Termo board hook judges what the latest state holds", () => {
  it("T-PLAY-S1280: five letters and enter dispatched before any render submit the word", async () => {
    const { result } = watch();

    await act(async () => {
      for (const letter of "abaco") {
        result.current.type(letter);
      }
      result.current.submit();
      await Promise.resolve();
    });

    expect(result.current.state.guesses.map((row) => row.guess)).toEqual([
      "abaco",
    ]);
  });

  it("T-PLAY-S1281: every word is committed as held before the commit with its judged row", async () => {
    const { result, commits } = watch();

    for (const word of WORDS) {
      for (const letter of word) {
        act(() => {
          result.current.type(letter);
        });
      }
      await act(async () => {
        result.current.submit();
        await Promise.resolve();
      });
    }

    expect(result.current.used).toBe(WORDS.length);
    for (const [row, word] of WORDS.entries()) {
      const judged = commits.findIndex((commit) => commit.used === row + 1);
      expect(commits[judged - 1], word).toEqual({
        pending: word,
        heldRow: row,
        used: row,
      });
    }
  });
});
