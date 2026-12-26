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

function bareFace(game: Game, label: string): StampFace {
  return {
    label,
    spoken: conclusion.remote.stampBareAria(games[game].conclusion.title),
  };
}

export function remoteFace(
  game: Game,
  { status, elapsedMs, hintsUsed }: DayGameState,
  termoGuesses: number | null,
): StampFace {
  const played = status === "played";
  if (game === "termo") {
    return played || termoGuesses !== null
      ? outcomeFace(termoOutcome(played ? null : termoGuesses))
      : bareFace(game, games.termo.outcome.wonLabel);
  }
  const copy = games[game].conclusion;
  const outcome = playedOutcome(copy, played);
  if (outcome !== undefined) {
    return outcomeFace(outcome);
  }
  if (elapsedMs === undefined) {
    return bareFace(game, conclusion.stampLabel);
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
