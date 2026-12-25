import { messages } from "../i18n";
import type { TermoJudgedRow } from "./types";

const copy = messages.games.termo.play;

export function rowLetter(
  judged: TermoJudgedRow | undefined,
  held: string | null,
  slot: number,
): string {
  if (judged !== undefined) {
    return judged.guess.charAt(slot);
  }
  return held === null ? "" : held.charAt(slot);
}

export function rowAria({
  row,
  maxGuesses,
  judged,
  held,
}: {
  readonly row: number;
  readonly maxGuesses: number;
  readonly judged: TermoJudgedRow | undefined;
  readonly held: string | null;
}): string {
  if (judged !== undefined) {
    return copy.rowAria(row + 1, maxGuesses, judged.guess, judged.tiles);
  }
  return held === null
    ? copy.rowEmptyAria(row + 1, maxGuesses)
    : copy.rowHeldAria(row + 1, maxGuesses, held);
}
