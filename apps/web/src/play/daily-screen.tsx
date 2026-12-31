"use client";

import type { DayGameState, Game } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { dailyPhase } from "@miolos/play/play/daily-phase";
import { useSawPlay } from "@miolos/play/play/just-ended";
import type { ConclusionResult, PlayCore } from "@miolos/play/play/types";
import { useEffect, useRef, type ReactNode } from "react";

import { DailyUnavailable } from "../components/daily-unavailable";
import {
  ConclusionView,
  preloadConclusionView,
  RemoteConclusionView,
} from "./conclusion-lazy";
import { EndingStage } from "./ending-stage";
import { JustEnded } from "./just-ended";
import { PastDay } from "./past-day";

type DailyScreenProps = {
  readonly game: Game;
  readonly claim: DayGameState | undefined;
  readonly state: PlayCore;
  readonly unavailable?: boolean;
  readonly view: ReactNode;
} & (
  | { readonly result: ConclusionResult; readonly conclusion?: never }
  | {
      readonly conclusion: {
        readonly render: () => ReactNode;
        readonly preload: () => void;
      };
      readonly result?: never;
    }
);

export function DailyScreen(props: DailyScreenProps) {
  return (
    <PastDay game={props.game} date={props.state.date}>
      <DailyLadder {...props} />
    </PastDay>
  );
}

function DailyLadder(props: DailyScreenProps) {
  const { game, state, view } = props;
  const preload = props.conclusion?.preload ?? preloadConclusionView;

  const preloadOnMount = useRef(preload);
  useEffect(() => {
    preloadOnMount.current();
  }, []);

  const copy = messages.games[game];
  const phase = dailyPhase(props);
  const sawPlay = useSawPlay(phase.kind === "board");
  const ended = sawPlay && state.endedElsewhere !== true;

  if (phase.kind === "missing") {
    return <DailyUnavailable copy={copy.play.unavailable} />;
  }

  if (phase.kind === "elsewhere") {
    return (
      <RemoteConclusionView
        game={game}
        date={state.date}
        copy={copy.conclusion}
        claim={phase.claim}
      />
    );
  }

  return (
    <EndingStage
      over={phase.kind === "over"}
      won={ended && state.status === "solved"}
      ending={() => (
        <JustEnded value={ended}>
          {props.conclusion === undefined ? (
            <ConclusionView
              game={game}
              date={state.date}
              copy={copy.conclusion}
              result={props.result}
            />
          ) : (
            props.conclusion.render()
          )}
        </JustEnded>
      )}
    >
      {view}
    </EndingStage>
  );
}
