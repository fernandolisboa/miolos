import type { DayGameState } from "@miolos/core";

import { messages } from "../i18n";
import type { ConclusionPicture } from "../play/types";

export function dayPicture(
  size: number,
  cells: readonly (0 | 1)[],
  claim: DayGameState | undefined,
): ConclusionPicture {
  const { reveal } = messages.games.nonogram;
  const name = claim?.motifName;
  const tones = claim?.motifTones;
  return {
    size,
    cells,
    ...(name
      ? { name, lead: reveal.lead, label: reveal.namedAria(name) }
      : { label: reveal.aria }),
    ...(tones ? { tones } : {}),
  };
}
