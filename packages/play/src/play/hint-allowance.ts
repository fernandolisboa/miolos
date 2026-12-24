import { FREE_HINTS_PER_PUZZLE } from "@miolos/core";

import { messages } from "../i18n";
import type { PlayCore } from "./types";

export function hintAllowed(
  state: Pick<PlayCore, "status"> & {
    readonly hint: { readonly used: number };
  },
  limit: number | null,
): boolean {
  return (
    limit !== null && state.hint.used < limit && state.status === "playing"
  );
}

export function hintsLeft(limit: number | null, used: number): number {
  return Math.max((limit ?? FREE_HINTS_PER_PUZZLE) - used, 0);
}

export function hintLabel(left: number): string {
  return left > 0
    ? messages.play.hint.available(left)
    : messages.play.hint.used;
}
