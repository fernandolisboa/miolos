import { drawFreeTermoWords } from "@miolos/games/termo-free";
import { useFreeTermoBoard } from "@miolos/play/free-play/use-free-termo";
import { useTermoVariant } from "@miolos/play/free-play/use-termo-variant";
import { freeTermoPlayReducer } from "@miolos/play/termo/state";
import type { TermoJudge } from "@miolos/play/termo/types";
import { useTermoBoard } from "@miolos/play/termo/use-termo-board";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useLayoutEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const [WORD = ""] = drawFreeTermoWords(20_261_015, 1);
const WORDS = ["abaco", "banho"];

type Verdict = Awaited<ReturnType<TermoJudge>>;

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

afterEach(() => {
  vi.unstubAllGlobals();
});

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

  it.each([
    ["Clássico", () => useFreeTermoBoard(WORD)],
    ["a variant", () => useTermoVariant([WORD, "banho"], 7)],
  ])(
    "T-PLAY-S1288: a letter that waits while %s holds the word starts the next one",
    async (_name, useBoard) => {
      let tapped = false;
      const { result } = renderHook(() => {
        const play = useBoard();
        if (play.state.pending !== null && !tapped) {
          tapped = true;
          setImmediate(() => {
            play.type("m");
          });
        }
        return play;
      });

      vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", false);
      for (const letter of "abaco") {
        result.current.type(letter);
      }
      result.current.submit();
      await waitFor(() => {
        expect(result.current.state.guesses).toHaveLength(1);
        expect(result.current.state.draft.join("")).toBe("m");
      });
    },
  );

  it("T-PLAY-S1289: a retry in the same commit as the verdict that held the word judges it again", async () => {
    const answers: ((action: Verdict) => void)[] = [];
    const judge = vi.fn(
      () =>
        new Promise<Verdict>((resolve) => {
          answers.push(resolve);
        }),
    );
    const { result } = renderHook(
      () => useTermoBoard("2026-12-25", judge, freeTermoPlayReducer).play,
    );
    act(() => {
      for (const letter of "abaco") {
        result.current.type(letter);
      }
      result.current.submit();
    });
    expect(judge).toHaveBeenCalledTimes(1);

    await act(async () => {
      answers[0]?.({ type: "held", reason: "offline" });
      await new Promise((resolve) => setTimeout(resolve));
      result.current.retry();
    });

    expect(judge).toHaveBeenCalledTimes(2);
  });
});
