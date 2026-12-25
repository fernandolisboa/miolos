import type { DayGameState, Game } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { dailyPhase } from "@miolos/play/play/daily-phase";
import { useSawPlay } from "@miolos/play/play/just-ended";
import type {
  ConclusionAnswer,
  ConclusionOutcome,
  ConclusionResult,
  PlayCore,
} from "@miolos/play/play/types";
import type { ReactNode } from "react";

import { EndingStage } from "../play/ending-stage";
import { DailyUnavailable } from "./daily-card";
import { DailyEnding, ElsewhereEnding } from "./daily-ending";

export function DailyScreen({
  game,
  claim,
  state,
  unavailable = false,
  loading,
  haptics,
  result,
  outcome,
  answer,
  lead,
  children,
}: {
  readonly game: Game;
  readonly claim: DayGameState | undefined;
  readonly state: PlayCore;
  readonly unavailable?: boolean;
  readonly loading: ReactNode;
  readonly haptics: ReactNode;
  readonly result: ConclusionResult;
  readonly outcome?: ConclusionOutcome | undefined;
  readonly answer?: ConclusionAnswer | undefined;
  readonly lead?: number;
  readonly children: (glowing: boolean) => ReactNode;
}) {
  const phase = dailyPhase({ state, claim, unavailable });
  const fresh = useSawPlay(phase.kind === "board");

  if (phase.kind === "missing") {
    return <DailyUnavailable game={game} />;
  }
  if (phase.kind === "waiting") {
    return loading;
  }
  if (phase.kind === "elsewhere") {
    return (
      <ElsewhereEnding game={game} claim={phase.claim} outcome={outcome} />
    );
  }

  const { conclusion } = messages.games[game];
  return (
    <>
      {haptics}
      <EndingStage
        over={phase.kind === "over"}
        won={fresh && state.status === "solved"}
        lead={lead}
        ending={() => (
          <DailyEnding
            game={game}
            date={state.date}
            result={result}
            outcome={
              outcome ??
              (state.status === "lost" && "played" in conclusion
                ? conclusion.played
                : undefined)
            }
            answer={answer}
            fresh={fresh}
          />
        )}
      >
        {children}
      </EndingStage>
    </>
  );
}
