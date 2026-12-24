"use client";

import {
  FREE_HINTS_PER_PUZZLE,
  hintAllowanceResponseSchema,
  type HintAllowanceResponse,
} from "@miolos/core";
import { apiGet } from "@miolos/play/api/client";
import { useMountFetch } from "@miolos/play/api/use-mount-fetch";
import { FreeHintsContext } from "@miolos/play/play/free-hints";
import type { ReactElement, ReactNode } from "react";

async function fetchHintAllowance(): Promise<
  HintAllowanceResponse | undefined
> {
  return await apiGet(
    "/hints",
    hintAllowanceResponseSchema,
    "hint allowance fetch skipped, every puzzle offers the default free hints",
  );
}

export function FetchedFreeHints({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  const fetched = useMountFetch(fetchHintAllowance);
  const settled = fetched?.freeHintsPerPuzzle ?? FREE_HINTS_PER_PUZZLE;
  const allowance = fetched === undefined ? null : settled;
  return <FreeHintsContext value={allowance}>{children}</FreeHintsContext>;
}
