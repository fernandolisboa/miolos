import type { Editable } from "@miolos/play/play/undo";
import { useEffect, useRef } from "react";

import { feel } from "./haptics";

export function useBoardHaptics({
  entries,
  notes,
  mistakes: { cells },
  status,
}: Pick<Editable, "entries" | "mistakes" | "status"> & {
  readonly notes?: readonly unknown[];
}): void {
  const mistakes = cells.length;
  const felt = useRef({ entries, notes, mistakes, status });

  useEffect(() => {
    const before = felt.current;
    felt.current = { entries, notes, mistakes, status };
    if (status === "solved" && before.status !== "solved") {
      feel("won");
    } else if (mistakes > before.mistakes) {
      feel("wrong");
    } else if (entries !== before.entries || notes !== before.notes) {
      feel("tick");
    }
  }, [entries, notes, mistakes, status]);
}

export function BoardHaptics({
  state,
}: {
  readonly state: Parameters<typeof useBoardHaptics>[0];
}): null {
  useBoardHaptics(state);
  return null;
}
