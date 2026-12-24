"use client";

import type { DailyTermoResponse } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { useServerDayClaim } from "@miolos/play/play/day-state";
import { elapsedMs } from "@miolos/play/play/timer";
import { useTermoPlay } from "@miolos/play/termo/use-termo-play";

import {
  ConclusionChunkFallback,
  resilientConclusion,
} from "../play/conclusion-lazy";
import { DailyScreen } from "../play/daily-screen";
import { PlaySkeleton, PlayView } from "./play-view";

const { Conclusion: TermoConclusion, preload: preloadTermoConclusion } =
  resilientConclusion(
    async () => (await import("./termo-conclusion")).TermoConclusion,
    () => <ConclusionChunkFallback copy={messages.games.termo.conclusion} />,
  );

export function TermoScreen({ daily }: { readonly daily: DailyTermoResponse }) {
  const claim = useServerDayClaim(daily.date, "termo");
  const play = useTermoPlay(daily, claim !== undefined);
  const { state } = play;

  return (
    <DailyScreen
      game="termo"
      claim={claim}
      state={state}
      unavailable={play.unavailable}
      conclusion={{
        render: () => (
          <TermoConclusion
            date={daily.date}
            result={{
              elapsedMs: elapsedMs(state.timer, state.now),
              hintsUsed: 0,
            }}
            live={
              state.answer === undefined
                ? undefined
                : {
                    won: state.status === "solved",
                    used: state.guesses.length,
                    canonical: state.answer,
                  }
            }
          />
        ),
        preload: preloadTermoConclusion,
      }}
      skeleton={<PlaySkeleton date={daily.date} />}
      view={<PlayView play={play} />}
    />
  );
}
