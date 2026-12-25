import { TERMO_MAX_GUESSES } from "@miolos/core";

import { messages } from "../i18n";
import type { ConclusionAnswer, ConclusionOutcome } from "./types";

const { outcome, dayWord } = messages.games.termo;

export const termoOutcome = (wonIn: number | null): ConclusionOutcome =>
  wonIn === null
    ? {
        state: "lost",
        label: outcome.lostLabel,
        detail: outcome.lostDetail(TERMO_MAX_GUESSES),
        aria: outcome.lostAria(TERMO_MAX_GUESSES),
      }
    : {
        state: "result",
        label: outcome.wonLabel,
        detail: outcome.wonDetail(wonIn, TERMO_MAX_GUESSES),
        aria: outcome.wonAria(wonIn, TERMO_MAX_GUESSES),
      };

export const termoAnswer = (
  wonIn: number | null,
  canonical: string,
): ConclusionAnswer => ({
  result:
    wonIn === null
      ? dayWord.lost(TERMO_MAX_GUESSES)
      : dayWord.won(wonIn, TERMO_MAX_GUESSES),
  lead: dayWord.lead,
  canonical,
});
