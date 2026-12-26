import { messages } from "@miolos/play/i18n";
import { dayPicture } from "@miolos/play/nonogram/day-picture";
import { submittedCells } from "@miolos/play/nonogram/engine";
import { nonogramHintExplanation } from "@miolos/play/nonogram/hint";
import { useNonogramPlay } from "@miolos/play/nonogram/use-nonogram-play";
import { hintReadout } from "@miolos/play/play/hint-readout";

import { DailyBoard } from "../daily/daily-board";
import { DailyPending } from "../daily/daily-pending";
import type { DailyPuzzle } from "../daily/daily-puzzle";
import { DailyRoute } from "../daily/daily-route";
import { useDailyClaim } from "../daily/use-daily-claim";
import { BoardHaptics } from "../play/board-haptics";
import { ClassicWell, useNonogramPending } from "./nonogram-well";
import { PictureFigure } from "./picture-figure";

const loading = <Loading />;

export function NonogramDaily() {
  return (
    <DailyRoute game="nonogram" loading={loading}>
      {(daily) => <NonogramGame daily={daily} />}
    </DailyRoute>
  );
}

function Loading() {
  return <DailyPending {...useNonogramPending(10, "classico")} />;
}

function NonogramGame({ daily }: { readonly daily: DailyPuzzle<"nonogram"> }) {
  const claim = useDailyClaim(daily.date, "nonogram");
  const play = useNonogramPlay(daily, claim !== undefined);
  const { state, elapsed, filled, target } = play;
  const { size, hint } = state;

  return (
    <DailyBoard
      game="nonogram"
      claim={claim}
      state={state}
      unavailable={state.solution === null}
      loading={loading}
      haptics={<BoardHaptics state={state} />}
      elapsed={elapsed}
      figure={(fresh) => (
        <PictureFigure
          picture={dayPicture(
            size,
            submittedCells(state.entries, size ** 2)!,
            claim,
          )}
          fresh={fresh}
        />
      )}
      readouts={{
        progress: messages.games.nonogram.play.progressShort(
          size,
          filled,
          target,
        ),
        hint: hintReadout(
          hint,
          nonogramHintExplanation(size, hint.reason),
          play,
        ),
        ...play.edits,
      }}
    >
      {(glowing) => (
        <ClassicWell state={state} controls={play} glowing={glowing} />
      )}
    </DailyBoard>
  );
}
