import { useEffect, useRef } from "react";

import { feel } from "../play/haptics";
import type { TermoGame } from "./termo-view";

export function useTermoHaptics({
  state: { draft, pending, notice, noticeNonce },
  status,
}: Pick<TermoGame, "state" | "status">): void {
  const felt = useRef({ draft, noticeNonce, status });

  useEffect(() => {
    const before = felt.current;
    felt.current = { draft, noticeNonce, status };
    if (status !== before.status) {
      feel(status === "won" ? "won" : "wrong");
    } else if (
      notice !== null &&
      pending === null &&
      noticeNonce !== before.noticeNonce
    ) {
      feel("wrong");
    } else if (draft !== before.draft) {
      feel("tick");
    }
  }, [draft, pending, notice, noticeNonce, status]);
}

export function TermoHaptics({
  game,
}: {
  readonly game: Pick<TermoGame, "state" | "status">;
}): null {
  useTermoHaptics(game);
  return null;
}
