import type { ReactNode } from "react";

import { messages } from "../i18n";
import {
  NONOGRAM_VARIANTS,
  type FreePlayLevel,
  type NonogramVariant,
} from "./catalog";
import { levelChoice, variantChoice, type Choice } from "./choice";

export function nonogramChoices({
  level,
  onLevel,
  variant,
  onVariant,
  icon,
}: {
  readonly level: FreePlayLevel;
  readonly onLevel: (level: FreePlayLevel) => void;
  readonly variant: NonogramVariant;
  readonly onVariant: (variant: NonogramVariant) => void;
  readonly icon: ReactNode;
}): readonly Choice[] {
  return [
    levelChoice(level, onLevel),
    {
      ...variantChoice(
        NONOGRAM_VARIANTS,
        messages.freePlay.variant,
        variant,
        onVariant,
      ),
      toggle: {
        on: "cores" satisfies NonogramVariant,
        off: "classico" satisfies NonogramVariant,
        icon,
      },
    },
  ];
}
