import {
  clueBarText,
  crosswordCellLabel,
} from "@miolos/play/crossword/cell-view";
import type { CrosswordPlayState } from "@miolos/play/crossword/state";
import type { CrosswordBoard } from "@miolos/play/crossword/use-crossword-board";
import { spacing } from "@miolos/ui/tokens";
import { useState } from "react";
import { View } from "react-native";

import { BoardWell } from "../play/board-well";
import { useAnnouncement } from "../play/use-announcement";
import { cellBox, CrosswordGrid } from "./crossword-board";
import { CluePanel } from "./clue-panel";
import { CrosswordKeyboard } from "./crossword-keyboard";

export const crosswordFit = (size: number) => ({
  floor: size === 7 ? 232 : 200,
  aspect: 0.98,
});

export function CrosswordView({
  board,
  glowing,
}: {
  readonly board: CrosswordBoard;
  readonly glowing: boolean;
}) {
  const { state } = board;
  useCaretAnnouncement(state);

  return (
    <>
      <BoardWell
        game="crossword"
        fit={crosswordFit(state.size)}
        cellBox={cellBox(state.size)}
      >
        {(side) => (
          <CrosswordGrid board={board} side={side} glowing={glowing} />
        )}
      </BoardWell>
      <View style={{ marginTop: spacing[2] }}>
        <CluePanel state={state} onSelect={board.selectEntry} />
      </View>
      <View style={{ marginTop: spacing[2] }}>
        <CrosswordKeyboard
          onLetter={board.typeLetter}
          onErase={board.backspace}
        />
      </View>
    </>
  );
}

// No focus follows the caret here, so a reader has to be told where it went.
function useCaretAnnouncement({
  clues,
  entries,
  selected,
  direction,
  size,
}: CrosswordPlayState): void {
  const clue = clueBarText(clues, selected, direction, size);
  const [said, setSaid] = useState({
    selected,
    clue,
    text: null as string | null,
  });

  if (said.selected !== selected || said.clue !== clue) {
    const label =
      selected === null
        ? null
        : crosswordCellLabel(selected, size, {
            blocked: false,
            value: entries[selected] ?? null,
            wrong: false,
          });
    setSaid({
      selected,
      clue,
      text:
        label === null || said.clue === clue || clue === null
          ? label
          : `${label}. ${clue}`,
    });
  }

  useAnnouncement(said.text, said.selected ?? 0);
}
