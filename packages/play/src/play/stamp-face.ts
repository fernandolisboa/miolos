import type { DayGameState, Game } from "@miolos/core";

import { formatElapsed, messages } from "../i18n";
import { playedOutcome } from "./conclusion-day";
import { termoOutcome } from "./termo-outcome";
import type { ConclusionOutcome, ConclusionResult } from "./types";

export interface StampFace {
  readonly label: string;
  readonly value?: string;
  readonly hints?: string;
  readonly spoken: string;
  readonly lost?: boolean;
}

const { conclusion, games } = messages;

export function outcomeFace({
  state,
  label,
  detail,
  aria,
}: ConclusionOutcome): StampFace {
  return { label, value: detail, spoken: aria, lost: state === "lost" };
}

export function timedFace(
  game: Game,
  { elapsedMs, hintsUsed }: ConclusionResult,
): StampFace {
  const value = formatElapsed(elapsedMs);
  return {
    label: conclusion.stampLabel,
    value,
    hints: conclusion.hints(hintsUsed),
    spoken: conclusion.stampAria(
      games[game].conclusion.title,
      value,
      hintsUsed,
    ),
  };
}

export function remoteFace(
  game: Game,
  { status, elapsedMs, hintsUsed }: DayGameState,
  termoGuesses: number | null,
): StampFace {
  const copy = games[game].conclusion;
  const played = status === "played";
  const outcome =
    game !== "termo"
      ? playedOutcome(copy, played)
      : played || termoGuesses !== null
        ? termoOutcome(played ? null : termoGuesses)
        : undefined;
  if (outcome !== undefined) {
    return outcomeFace(outcome);
  }
  if (elapsedMs === undefined || game === "termo") {
    return {
      label:
        game === "termo" ? games.termo.outcome.wonLabel : conclusion.stampLabel,
      spoken: conclusion.remote.stampBareAria(copy.title),
    };
  }
  if (hintsUsed !== undefined) {
    return timedFace(game, { elapsedMs, hintsUsed });
  }
  const value = formatElapsed(elapsedMs);
  return {
    label: conclusion.stampLabel,
    value,
    spoken: conclusion.remote.stampTimeAria(copy.title, value),
  };
}
