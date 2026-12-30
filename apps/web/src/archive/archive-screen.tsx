"use client";

import type { Game } from "@miolos/core";
import { usePriorConclusion } from "@miolos/play/archive/use-prior-conclusion";
import { messages } from "@miolos/play/i18n";
import { useSawPlay } from "@miolos/play/play/just-ended";
import type { PlayCore } from "@miolos/play/play/types";
import { isClosedAndFrozen } from "@miolos/play/play/use-play-lifecycle";
import type { ReactNode } from "react";

import { DailyUnavailable } from "../components/daily-unavailable";
import { EndingStage } from "../play/ending-stage";
import { JustEnded } from "../play/just-ended";
import { LateResult } from "./late-result";

export function ArchiveScreen({
  game,
  state,
  unavailable = false,
  skeleton,
  view,
}: {
  readonly game: Game;
  readonly state: PlayCore;
  readonly unavailable?: boolean;
  readonly skeleton: ReactNode;
  readonly view: ReactNode;
}) {
  const alreadyConcluded = usePriorConclusion(game, state.date);
  const closed = isClosedAndFrozen(state);
  const sawPlay = useSawPlay(!unavailable && state.hydrated && !closed);
  const ended = sawPlay && state.endedElsewhere !== true;

  if (unavailable) {
    return <DailyUnavailable copy={messages.games[game].play.unavailable} />;
  }

  if (!state.hydrated) {
    return skeleton;
  }

  return (
    <EndingStage
      over={closed}
      won={ended && state.status === "solved"}
      ending={() => (
        <JustEnded value={ended}>
          <LateResult
            game={game}
            date={state.date}
            outcome={state.status === "solved" ? "won" : "lost"}
            alreadyConcluded={alreadyConcluded}
          />
        </JustEnded>
      )}
    >
      {view}
    </EndingStage>
  );
}
