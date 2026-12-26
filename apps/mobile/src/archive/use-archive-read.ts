import { platform } from "@miolos/play/platform";
import { useIsFocused } from "expo-router";
import { useEffect, useState } from "react";

import type { ArchiveAnswer } from "./archive-read";

// Kept in memory alone, so a killed puzzle is gone at the next look.
export function useArchiveRead<T>(read: () => Promise<ArchiveAnswer<T>>) {
  const [answer, setAnswer] = useState<ArchiveAnswer<T>>();
  const [returns, setReturns] = useState(0);
  const focused = useIsFocused();

  useEffect(() => {
    const again = () => {
      setReturns((count) => count + 1);
    };
    const { lifecycle } = platform();
    const leaveShow = lifecycle.listen("show", again);
    const leaveOnline = lifecycle.listen("online", again);
    return () => {
      leaveShow();
      leaveOnline();
    };
  }, []);

  useEffect(() => {
    if (!focused) {
      return;
    }
    let current = true;
    void read().then((next) => {
      if (current) {
        setAnswer((last) =>
          next.kind === "failed" && last !== undefined && last.kind !== "failed"
            ? last
            : next,
        );
      }
    });
    return () => {
      current = false;
    };
  }, [read, focused, returns]);

  return {
    answer,
    retry: () => {
      setAnswer(undefined);
      setReturns((count) => count + 1);
    },
  };
}
