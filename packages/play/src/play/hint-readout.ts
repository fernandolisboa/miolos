import type { HintState } from "./types";

export interface HintControl {
  readonly used: number;
  readonly explain: string | null;
  readonly cell: number | null;
  readonly ready: boolean;
  readonly onReveal: () => void;
}

export function hintReadout<R>(
  hint: HintState<R>,
  explain: string | null,
  {
    hintReady,
    revealHint,
  }: { readonly hintReady: boolean; readonly revealHint: () => void },
): HintControl {
  return {
    used: hint.used,
    explain,
    cell: hint.lastIndex,
    ready: hintReady,
    onReveal: revealHint,
  };
}
