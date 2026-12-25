import { placedClues, type NonogramClues } from "@miolos/games/nonogram";

import { cellStateOf } from "./engine";
import { nonogramFormed, type NonogramMark } from "./state";
import type { PictureRules } from "./use-picture-marks";

export const NONOGRAM_PICTURE_RULES: PictureRules<
  NonogramMark,
  number,
  NonogramClues
> = {
  formed: nonogramFormed,
  placed: (clues, entries) => placedClues(clues, entries.map(cellStateOf)),
};
