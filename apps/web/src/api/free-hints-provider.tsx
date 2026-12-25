"use client";

import { useFetchedFreeHints } from "@miolos/play/api/use-fetched-free-hints";
import { FreeHintsContext } from "@miolos/play/play/free-hints";
import type { ReactElement, ReactNode } from "react";

export function FetchedFreeHints({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return (
    <FreeHintsContext value={useFetchedFreeHints()}>
      {children}
    </FreeHintsContext>
  );
}
