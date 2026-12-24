import type { Editable } from "@miolos/play/play/undo";
import { useEffect, useRef } from "react";

import { feel } from "./haptics";

export function useBoardHaptics({
  entries,
  mistakes: { cells },
  status,
}: Pick<Editable, "entries" | "mistakes" | "status">): void {
  const mistakes = cells.length;
  const felt = useRef({ entries, mistakes, status });

  useEffect(() => {
    const before = felt.current;
    felt.current = { entries, mistakes, status };
    if (status === "solved" && before.status !== "solved") {
      feel("won");
    } else if (mistakes > before.mistakes) {
      feel("wrong");
    } else if (entries !== before.entries) {
      feel("tick");
    }
  }, [entries, mistakes, status]);
}
