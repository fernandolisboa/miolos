"use client";

import type { StatsCalendarResponse, StatsResponse } from "@miolos/core";

import { earnedMedals, type EarnedMedal } from "../medals/art";
import { useMedals } from "../medals/use-medals";
import { hasNoResults } from "./game-stats";
import { useFullDays } from "./use-full-days";
import { useStats } from "./use-stats";
import { useStatsCalendar } from "./use-stats-calendar";

export interface Statistics {
  readonly stats: StatsResponse;
  readonly fullDates: readonly string[];
  readonly calendar: StatsCalendarResponse;
  readonly medals: readonly EarnedMedal[];
  readonly empty: boolean;
}

// The four answers show together: each one decides how tall the page above the
// others is, so one drawn early would move when the next arrives.
export function useStatistics(): Statistics | null | undefined {
  const stats = useStats();
  const fullDays = useFullDays();
  const calendar = useStatsCalendar();
  const medals = useMedals();

  if (stats === null || fullDays === null || calendar === null) {
    return null;
  }
  if (
    stats === undefined ||
    fullDays === undefined ||
    calendar === undefined ||
    medals === undefined
  ) {
    return undefined;
  }
  return {
    stats,
    fullDates: fullDays.dates,
    calendar,
    medals: earnedMedals(medals?.medals ?? []),
    empty: hasNoResults(stats),
  };
}
