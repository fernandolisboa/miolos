import { messages } from "../i18n";

import {
  activeEntry,
  colOf,
  rowOf,
  type CrosswordClue,
  type CrosswordDirection,
} from "./grid";

const copy = messages.games.crossword.play;

export function crosswordCellLabel(
  index: number,
  size: number,
  {
    blocked,
    value,
    wrong,
  }: {
    readonly blocked: boolean;
    readonly value: string | null;
    readonly wrong: boolean;
  },
): string {
  const label = blocked
    ? copy.blockAria
    : copy.cellAria(rowOf(index, size) + 1, colOf(index, size) + 1, value);
  return wrong ? messages.play.wrongCell(label) : label;
}

export function clueBarText(
  clues: readonly CrosswordClue[],
  selected: number | null,
  direction: CrosswordDirection,
  size: number,
): string | null {
  if (selected === null) {
    return copy.cluePrompt;
  }
  const clue = activeEntry(clues, selected, direction, size);
  return clue === undefined ? null : clueName(clue);
}

export const clueName = (clue: CrosswordClue): string =>
  `${copy.clueLabel(clue.number, clue.direction)} · ${clue.clue}`;

// The list's heading already says the direction; `clueName` is for a reader.
export const clueListText = (clue: CrosswordClue): string =>
  `${String(clue.number)} · ${clue.clue}`;
