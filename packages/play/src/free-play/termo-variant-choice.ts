import { TERMO_VARIANTS, type TermoVariant } from "@miolos/games/termo";

import { messages } from "../i18n";
import { variantChoice, type Choice } from "./choice";

const VARIANTS = Object.keys(TERMO_VARIANTS) as readonly TermoVariant[];

export function termoVariantChoice(
  variant: TermoVariant,
  onSelect: (variant: TermoVariant) => void,
): Choice {
  return variantChoice(VARIANTS, messages.freePlay.variant, variant, onSelect);
}
