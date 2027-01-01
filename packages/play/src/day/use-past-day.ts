import { useDayTruth } from "./day-truth";

export function usePastDay(date: string): boolean {
  const served = useDayTruth()?.date;
  return served !== undefined && served > date;
}
