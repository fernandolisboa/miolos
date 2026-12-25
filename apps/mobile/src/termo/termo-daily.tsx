import { termoGuessesOn } from "@miolos/play/hub/done-summary";
import { platform } from "@miolos/play/platform";
import { elapsedMs } from "@miolos/play/play/timer";
import { termoAnswer, termoOutcome } from "@miolos/play/play/termo-outcome";
import { useTermoPlay } from "@miolos/play/termo/use-termo-play";
import { useEffect, type ReactNode } from "react";

import { copy } from "../copy";
import { useDailyRules } from "../daily/daily-frame";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute } from "../daily/daily-route";
import { DailyScreen } from "../daily/daily-screen";
import { useDailyClaim } from "../daily/use-daily-claim";
import { useTermoStats } from "../day/termo-stats";
import { TO_HOJE } from "../ui/back-link";
import { REVEAL_MS } from "./termo-board";
import { TermoFrame } from "./termo-frame";
import { TermoSkeleton, TermoView, useClassicGame } from "./termo-view";
import { TermoHaptics } from "./use-termo-haptics";

const variant = "classico";

function Frame({
  used,
  children,
}: {
  readonly used: number | null;
  readonly children: ReactNode;
}) {
  return (
    <TermoFrame
      variant={variant}
      back={TO_HOJE}
      rules={useDailyRules()}
      used={used}
    >
      {children}
    </TermoFrame>
  );
}

const loading = (
  <Frame used={null}>
    <TermoSkeleton variant={variant} note={copy.daily.loading} />
  </Frame>
);

export function TermoDaily() {
  return (
    <DailyRoute game="termo" loading={loading}>
      {(daily) => <TermoGame daily={daily} />}
    </DailyRoute>
  );
}

function TermoGame({ daily }: { readonly daily: DailyPuzzle<"termo"> }) {
  const claim = useDailyClaim(daily.date, "termo");
  const play = useTermoPlay(daily, claim !== undefined);
  const game = useClassicGame(play);
  const { state, used, retry } = play;
  const open = state.status === "playing";
  const stats = useTermoStats(open && claim?.status === "completed");
  useEffect(() => platform().lifecycle.listen("show", retry), [retry]);

  const lost = open ? claim?.status === "played" : state.status === "lost";
  const wonIn = lost
    ? null
    : open
      ? (termoGuessesOn(stats, daily.date) ?? undefined)
      : used;

  return (
    <DailyScreen
      game="termo"
      claim={claim}
      state={state}
      unavailable={play.unavailable}
      loading={loading}
      haptics={<TermoHaptics game={game} />}
      result={{ elapsedMs: elapsedMs(state.timer, state.now), hintsUsed: 0 }}
      outcome={wonIn === undefined ? undefined : termoOutcome(wonIn)}
      answer={
        wonIn === undefined || state.answer === undefined
          ? undefined
          : termoAnswer(wonIn, state.answer)
      }
      lead={REVEAL_MS}
    >
      {(glowing) => (
        <Frame used={used}>
          <TermoView
            variant={variant}
            game={game}
            glowing={glowing}
            onRetry={state.held ? retry : undefined}
          />
        </Frame>
      )}
    </DailyScreen>
  );
}
