import { messages } from "../i18n";
import type { PaintMode } from "./state";

const copy = messages.games.binairo.play.controls;

export const BINAIRO_DIGITS = [
  { value: 0, label: copy.zero, aria: copy.zeroAria },
  { value: 1, label: copy.one, aria: copy.oneAria },
] as const;

export function isActiveDigit(paint: PaintMode, value: 0 | 1): boolean {
  return paint.kind === "paint" && paint.value === value;
}
