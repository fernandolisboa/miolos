import type { KeyboardState } from "@miolos/games/termo";

import { messages } from "../i18n";
import { qwertySlots } from "../play/qwerty";

const copy = messages.games.termo.play.keyboard;

export const TERMO_KEY_ROWS = qwertySlots(["erase", "enter"]);

export interface TermoKeyHandlers {
  readonly onLetter: (letter: string) => void;
  readonly onEnter: () => void;
  readonly onErase: () => void;
}

export function pressTermoKey(id: string, handlers: TermoKeyHandlers): void {
  if (id === "enter") {
    handlers.onEnter();
  } else if (id === "erase") {
    handlers.onErase();
  } else {
    handlers.onLetter(id);
  }
}

export function termoKeyAria(id: string, state: KeyboardState): string {
  if (id === "enter") {
    return copy.enterAria;
  }
  if (id === "erase") {
    return copy.eraseAria;
  }
  const tile = state[id];
  return tile === undefined
    ? copy.letterAria(id)
    : copy.letterStateAria(id, tile);
}
