"use client";

import type { DayGameState, Game } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import type { ConclusionResult, PlayCore } from "@miolos/play/play/types";
import { isClosedAndFrozen } from "@miolos/play/play/use-play-lifecycle";
import { useEffect, useRef, type ReactNode } from "react";

import { DailyUnavailable } from "../components/daily-unavailable";
import {
  ConclusionView,
  preloadConclusionView,
  RemoteConclusionView,
} from "./conclusion-lazy";
import { EndingStage } from "./ending-stage";
import { JustEnded, useSawPlay } from "./just-ended";

type DailyScreenProps = {
  readonly game: Game;
  readonly claim: DayGameState | undefined;
  readonly state: PlayCore;
  readonly unavailable?: boolean;
  readonly skeleton: ReactNode;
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
  const { game, claim, state, unavailable = false, skeleton, view } = props;
  const preload = props.conclusion?.preload ?? preloadConclusionView;

  const preloadOnMount = useRef(preload);
  useEffect(() => {
    preloadOnMount.current();
  }, []);

  const copy = messages.games[game];
  const closed = isClosedAndFrozen(state);
  const ended = useSawPlay(
    !unavailable && state.hydrated && !closed && claim === undefined,
  );

  if (unavailable) {
    return <DailyUnavailable copy={copy.play.unavailable} />;
  }

  if (!state.hydrated) {
    return skeleton;
  }

  if (!closed && claim !== undefined) {
    return (
      <RemoteConclusionView
        game={game}
        date={state.date}
        copy={copy.conclusion}
        claim={claim}
      />
    );
  }

  return (
    <EndingStage
      over={closed}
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
