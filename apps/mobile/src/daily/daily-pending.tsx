import type { ComponentProps } from "react";

import { copy } from "../copy";
import { PendingWell } from "../play/pending-well";
import { DailyFrame } from "./daily-frame";

export function DailyPending(
  well: Omit<ComponentProps<typeof PendingWell>, "note">,
) {
  return (
    <DailyFrame game={well.game} state={{ kind: "loading" }}>
      <PendingWell {...well} note={copy.daily.loading} />
    </DailyFrame>
  );
}
