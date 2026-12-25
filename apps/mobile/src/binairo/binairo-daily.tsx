import { binairoHintExplanation } from "@miolos/play/binairo/hint";
import { useBinairoPlay } from "@miolos/play/binairo/use-binairo-play";
import { messages } from "@miolos/play/i18n";
import { hintReadout } from "@miolos/play/play/hint-readout";

import { DailyBoard } from "../daily/daily-board";
import { DailyPending } from "../daily/daily-pending";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute } from "../daily/daily-route";
import { useDailyClaim } from "../daily/use-daily-claim";
import { BoardHaptics } from "../play/board-haptics";
import { BinairoWell, binairoPending } from "./binairo-well";

const loading = <DailyPending {...binairoPending} />;

export function BinairoDaily() {
  return (
    <DailyRoute game="binairo" loading={loading}>
      {(daily) => <BinairoGame daily={daily} />}
    </DailyRoute>
  );
}

function BinairoGame({ daily }: { readonly daily: DailyPuzzle<"binairo"> }) {
  const claim = useDailyClaim(daily.date, "binairo");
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
