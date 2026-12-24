import type { HintState } from "./types";

export interface HintReadout {
  readonly used: number;
  readonly explain: string | null;
  readonly cell: number | null;
}

export function hintReadout<R>(
  hint: HintState<R>,
  explain: string | null,
): HintReadout {
  return { used: hint.used, explain, cell: hint.lastIndex };
}
