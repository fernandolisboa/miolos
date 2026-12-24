import type { HintState } from "@miolos/play/play/types";

import type { PlayChromeReadouts } from "./screen-chrome";

export function hintReadout<R>(
  hint: HintState<R>,
  explain: string | null,
): Pick<NonNullable<PlayChromeReadouts["hint"]>, "used" | "explain" | "cell"> {
  return { used: hint.used, explain, cell: hint.lastIndex };
}
