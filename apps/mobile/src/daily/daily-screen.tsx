import type { DayGameState, Game } from "@miolos/core";
import { usePriorConclusion } from "@miolos/play/archive/use-prior-conclusion";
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

import { LateResult } from "../archive/late-result";
import { LocalConclusion, RemoteConclusion } from "../conclusion/conclusion";
import { EndingStage } from "../play/ending-stage";
import { DailyUnavailable } from "./daily-card";
import { useDailyPlace } from "./daily-place";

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
  figure,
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
  readonly figure?: (fresh: boolean) => ReactNode;
  readonly children: (glowing: boolean) => ReactNode;
}) {
  const phase = dailyPhase({ state, claim, unavailable });
  const fresh = useSawPlay(phase.kind === "board");
  const { archived } = useDailyPlace();
  // Read while the board is up: a game won here must not count as won before.
  const alreadyConcluded = usePriorConclusion(game, state.date);

  if (phase.kind === "missing") {
    return <DailyUnavailable game={game} />;
  }
  if (phase.kind === "waiting") {
    return loading;
  }
  if (phase.kind === "elsewhere") {
    return (
      <RemoteConclusion game={game} date={state.date} claim={phase.claim} />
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
        ending={() =>
          archived === undefined ? (
            <LocalConclusion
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
              figure={figure?.(fresh)}
            />
          ) : (
            <LateResult
              game={game}
              date={state.date}
              outcome={state.status === "solved" ? "won" : "lost"}
              alreadyConcluded={alreadyConcluded}
              word={answer?.canonical}
              fresh={fresh}
            />
          )
        }
      >
        {children}
      </EndingStage>
    </>
  );
}
