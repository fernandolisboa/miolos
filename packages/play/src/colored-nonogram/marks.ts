import {
  formsColoredClue,
  placedColoredClues,
  type ColoredNonogramClues,
  type ColoredRun,
} from "@miolos/games/colored-nonogram";

import type { PictureRules } from "../nonogram/use-picture-marks";

export const COLORED_PICTURE_RULES: PictureRules<
  number,
  ColoredRun,
  ColoredNonogramClues
> = { formed: formsColoredClue, placed: placedColoredClues };
