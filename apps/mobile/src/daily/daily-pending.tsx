import type { ComponentProps } from "react";

import { copy } from "../copy";
import { BoardWell } from "../play/board-well";
import { PlayFrame } from "../play/play-frame";
import { WaitingNote } from "../play/waiting-note";
import { TO_HOJE } from "../ui/back-link";

export function DailyPending(
  well: Omit<ComponentProps<typeof BoardWell>, "overlay">,
) {
  return (
    <PlayFrame game={well.game} back={TO_HOJE} state={{ kind: "loading" }}>
      <BoardWell
        {...well}
        overlay={<WaitingNote>{copy.daily.loading}</WaitingNote>}
      />
    </PlayFrame>
  );
}
