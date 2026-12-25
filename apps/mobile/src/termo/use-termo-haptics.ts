import type { TermoBoardStatus } from "@miolos/games/termo";
import type { TermoVariantState } from "@miolos/play/free-play/use-termo-variant";
import { useEffect, useRef } from "react";

import { feel } from "../play/haptics";

export function useTermoHaptics(
  {
    draft,
    notice,
    noticeNonce,
  }: Pick<TermoVariantState, "draft" | "notice" | "noticeNonce">,
  status: TermoBoardStatus,
): void {
  const felt = useRef({ draft, noticeNonce, status });

  useEffect(() => {
    const before = felt.current;
    felt.current = { draft, noticeNonce, status };
    if (status !== before.status) {
      feel(status === "won" ? "won" : "wrong");
    } else if (notice !== null && noticeNonce !== before.noticeNonce) {
      feel("wrong");
    } else if (draft !== before.draft) {
      feel("tick");
    }
  }, [draft, notice, noticeNonce, status]);
}
