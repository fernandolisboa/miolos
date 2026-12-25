import type { StatsResponse } from "@miolos/core";
import { platform } from "@miolos/play/platform";
import { fetchStats } from "@miolos/play/stats/stats-client";
import { useIsFocused } from "expo-router";
import { useEffect, useState } from "react";

import { useKnownDay } from "./known-day";

// The server knows the guesses only once it holds the game, so it is asked then,
// and again on the next visit or when the network returns if it did not answer.
export function useTermoStats(
  claimed: boolean,
): StatsResponse | null | undefined {
  const [stats, setStats] = useState<StatsResponse | null>();
  const [returns, setReturns] = useState(0);
  const focused = useIsFocused();
  const asks = useKnownDay().state === "live" && claimed;
  const answered = stats != null;

  useEffect(
    () =>
      platform().lifecycle.listen("online", () => {
        setReturns((count) => count + 1);
      }),
    [],
  );

  useEffect(() => {
    if (!asks || answered) {
      return;
    }
    let current = true;
    void fetchStats().then((next) => {
      if (current) {
        setStats(next ?? null);
      }
    });
    return () => {
      current = false;
    };
  }, [asks, answered, focused, returns]);

  return asks || answered ? stats : null;
}
