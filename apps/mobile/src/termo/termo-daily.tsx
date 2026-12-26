import type { DayGameState } from "@miolos/core";
import { termoGuessesOn } from "@miolos/play/hub/done-summary";
import { platform } from "@miolos/play/platform";
import { elapsedMs } from "@miolos/play/play/timer";
import { termoAnswer, termoOutcome } from "@miolos/play/play/termo-outcome";
import { useTermoPlay } from "@miolos/play/termo/use-termo-play";
import { useEffect, type ReactNode } from "react";

import { copy } from "../copy";
import { ElsewhereEnding } from "../daily/daily-ending";
import { useDailyPlace } from "../daily/daily-place";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute, type Archivable } from "../daily/daily-route";
import { DailyScreen } from "../daily/daily-screen";
import { useTermoStats } from "../day/termo-stats";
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
  const { back, rules, note } = useDailyPlace();

  return (
    <TermoFrame
      variant={variant}
      back={back}
      rules={rules}
      underTitle={note}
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

export function TermoDaily({ date }: Archivable) {
  return (
    <DailyRoute date={date} game="termo" loading={loading}>
      {(daily, claim) => <TermoGame daily={daily} claim={claim} />}
    </DailyRoute>
  );
}

function TermoGame({
  daily,
  claim,
}: {
  readonly daily: DailyPuzzle<"termo">;
  readonly claim: DayGameState | undefined;
}) {
  const play = useTermoPlay(daily, claim !== undefined);
  const game = useClassicGame(play);
  const { state, used, retry } = play;
  useEffect(() => platform().lifecycle.listen("show", retry), [retry]);

  const wonIn =
    state.status === "playing"
      ? undefined
      : state.status === "lost"
        ? null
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
      elsewhere={(held) => <TermoElsewhere date={daily.date} claim={held} />}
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

function TermoElsewhere({
  date,
  claim,
}: {
  readonly date: string;
  readonly claim: DayGameState;
}) {
  const stats = useTermoStats(claim.status === "completed");
  const wonIn =
    claim.status === "played"
      ? null
      : (termoGuessesOn(stats, date) ?? undefined);

  return (
    <ElsewhereEnding
      game="termo"
      claim={claim}
      outcome={wonIn === undefined ? undefined : termoOutcome(wonIn)}
    />
  );
}
