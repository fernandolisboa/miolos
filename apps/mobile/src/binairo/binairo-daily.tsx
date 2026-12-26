import type { DayGameState } from "@miolos/core";
import { binairoHintExplanation } from "@miolos/play/binairo/hint";
import { useBinairoPlay } from "@miolos/play/binairo/use-binairo-play";
import { messages } from "@miolos/play/i18n";
import { hintReadout } from "@miolos/play/play/hint-readout";

import { DailyBoard } from "../daily/daily-board";
import { DailyPending } from "../daily/daily-pending";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute, type Archivable } from "../daily/daily-route";
import { BoardHaptics } from "../play/board-haptics";
import { BinairoWell, binairoPending } from "./binairo-well";

const loading = <DailyPending {...binairoPending} />;

export function BinairoDaily({ date }: Archivable) {
  return (
    <DailyRoute date={date} game="binairo" loading={loading}>
      {(daily, claim) => <BinairoGame daily={daily} claim={claim} />}
    </DailyRoute>
  );
}

function BinairoGame({
  daily,
  claim,
}: {
  readonly daily: DailyPuzzle<"binairo">;
  readonly claim: DayGameState | undefined;
}) {
  const play = useBinairoPlay(daily, claim !== undefined);
  const { state, elapsed, filled } = play;
  const { hint } = state;

  return (
    <DailyBoard
      game="binairo"
      claim={claim}
      state={state}
      loading={loading}
      haptics={<BoardHaptics state={state} />}
      elapsed={elapsed}
      readouts={{
        progress: messages.games.binairo.play.progressShort(
          filled,
          state.givens.length,
        ),
        hint: hintReadout(hint, binairoHintExplanation(hint.reason), play),
        ...play.edits,
      }}
    >
      {(glowing) => (
        <BinairoWell state={state} controls={play} glowing={glowing} />
      )}
    </DailyBoard>
  );
}
