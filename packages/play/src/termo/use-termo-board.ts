import { deriveKeyboardState } from "@miolos/games/termo";
import {
  useCallback,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useReducer,
  type Dispatch,
} from "react";

import { initTermoPlayState, type TermoPlayReducer } from "./state";
import type { TermoJudge, TermoPlay, TermoPlayAction } from "./types";

export function useTermoBoard(
  date: string,
  judge: TermoJudge,
  reduce: TermoPlayReducer,
): { readonly play: TermoPlay; readonly dispatch: Dispatch<TermoPlayAction> } {
  const [state, dispatch] = useReducer(reduce, date, initTermoPlayState);

  const { pending, held, noticeNonce } = state;
  const judgePending = useEffectEvent((word: string) => {
    void Promise.resolve(judge(state, word)).then((verdict) => {
      dispatch({ type: "verdict", noticeNonce, verdict });
    });
  });
  // A layout effect: a letter already waiting to be typed must find the word judged.
  // `noticeNonce` is there for a retry batched with the verdict that held the word.
  useLayoutEffect(() => {
    if (pending !== null && !held) {
      judgePending(pending);
    }
  }, [pending, held, noticeNonce]);

  const type = useCallback((letter: string) => {
    dispatch({ type: "type", letter });
  }, []);

  const erase = useCallback(() => {
    dispatch({ type: "erase" });
  }, []);

  const select = useCallback((slot: number) => {
    dispatch({ type: "select", slot });
  }, []);

  const submit = useCallback(() => {
    dispatch({ type: "submit" });
  }, []);

  const retry = useCallback(() => {
    dispatch({ type: "retry" });
  }, []);

  const keyboardState = useMemo(
    () => deriveKeyboardState(state.guesses),
    [state.guesses],
  );

  const live = state.status === "playing";

  return {
    play: {
      state,
      used: state.guesses.length,
      activeRow: live && state.pending === null ? state.guesses.length : null,
      heldRow: state.pending === null ? null : state.guesses.length,
      keyboardState,
      unavailable: state.gone,
      type,
      erase,
      select,
      submit,
      retry,
    },
    dispatch,
  };
}
