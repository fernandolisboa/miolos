import type { PlayCore } from "@miolos/play/play/types";
import { useEffect, useRef } from "react";

import { feel } from "./haptics";

export function useBoardHaptics({
  entries,
  mistakes,
  status,
}: {
  readonly entries: readonly unknown[];
  readonly mistakes: number;
  readonly status: PlayCore["status"];
}): void {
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
