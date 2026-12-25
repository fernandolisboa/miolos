import {
  FREE_HINTS_PER_PUZZLE,
  hintAllowanceResponseSchema,
  type HintAllowanceResponse,
} from "@miolos/core";

import { apiGet } from "./client";
import { useMountFetch } from "./use-mount-fetch";

async function fetchHintAllowance(): Promise<
  HintAllowanceResponse | undefined
> {
  return await apiGet(
    "/hints",
    hintAllowanceResponseSchema,
    "hint allowance fetch skipped, every puzzle offers the default free hints",
  );
}

export function useFetchedFreeHints(): number | null {
  const fetched = useMountFetch(fetchHintAllowance);
  return fetched === undefined
    ? null
    : (fetched?.freeHintsPerPuzzle ?? FREE_HINTS_PER_PUZZLE);
}
