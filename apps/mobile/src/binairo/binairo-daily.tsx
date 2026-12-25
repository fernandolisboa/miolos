import { binairoHintExplanation } from "@miolos/play/binairo/hint";
import { useBinairoPlay } from "@miolos/play/binairo/use-binairo-play";
import { messages } from "@miolos/play/i18n";
import { hintReadout } from "@miolos/play/play/hint-readout";

import { DailyPending } from "../daily/daily-pending";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute } from "../daily/daily-route";
import { DailyScreen } from "../daily/daily-screen";
import { useDailyClaim } from "../daily/use-daily-claim";
import { BoardHaptics } from "../play/board-haptics";
import { PlayFrame } from "../play/play-frame";
import { TO_HOJE } from "../ui/back-link";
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
  const { state, elapsed, filled, ...controls } = useBinairoPlay(
    daily,
    claim !== undefined,
  );
  const { hint } = state;

  return (
    <DailyScreen
      game="binairo"
      claim={claim}
      state={state}
      loading={loading}
      haptics={<BoardHaptics state={state} />}
      result={{ elapsedMs: elapsed, hintsUsed: hint.used }}
    >
      {(glowing) => (
        <PlayFrame
          game="binairo"
          back={TO_HOJE}
          clock={elapsed}
          state={{
            kind: "playing",
            readouts: {
              progress: messages.games.binairo.play.progressShort(
                filled,
                state.givens.length,
              ),
              hint: {
                ...hintReadout(hint, binairoHintExplanation(hint.reason)),
                ready: controls.hintReady,
                onReveal: controls.revealHint,
              },
              ...controls.edits,
            },
          }}
        >
          <BinairoWell state={state} controls={controls} glowing={glowing} />
        </PlayFrame>
      )}
    </DailyScreen>
  );
}
