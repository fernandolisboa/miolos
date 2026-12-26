import {
  clueBarText,
  crosswordCellLabel,
} from "@miolos/play/crossword/cell-view";
import type { CrosswordPlayState } from "@miolos/play/crossword/state";
import type { CrosswordBoard } from "@miolos/play/crossword/use-crossword-board";
import { useWrongCells } from "@miolos/play/play/use-wrong-cells";
import { spacing } from "@miolos/ui/tokens";
import { useState, type ReactNode } from "react";
import { View } from "react-native";

import { BoardWell } from "../play/board-well";
import { useAnnouncement } from "../play/use-announcement";
import { CluePanel, ClueRowSkeleton } from "./clue-panel";
import { CrosswordGrid, CrosswordSkeleton } from "./crossword-board";
import {
  CrosswordKeyboard,
  CrosswordKeyboardSkeleton,
} from "./crossword-keyboard";
import { cellBox, crosswordLayout } from "./layout";

const wellOf = (size: number) => ({
  game: "crossword" as const,
  fit: crosswordLayout(size).fit,
  cellBox: cellBox(size),
});

export const crosswordPending = (size: number) => ({
  ...wellOf(size),
  rows: (
    <Rows>
      <ClueRowSkeleton />
      <CrosswordKeyboardSkeleton />
    </Rows>
  ),
  children: (side: number) => <CrosswordSkeleton side={side} size={size} />,
});

export function CrosswordView({
  board,
  glowing,
}: {
  readonly board: CrosswordBoard;
  readonly glowing: boolean;
}) {
  const { state } = board;
  const wrong = useWrongCells(
    "crossword",
    state.solution,
    null,
    state.entries,
    state.mistakes,
  );
  useCaretAnnouncement(state, wrong);

  return (
    <>
      <BoardWell {...wellOf(state.size)}>
        {(side) => (
          <CrosswordGrid
            board={board}
            wrong={wrong}
            side={side}
            glowing={glowing}
          />
        )}
      </BoardWell>
      <Rows>
        <CluePanel state={state} onSelect={board.selectEntry} />
        <CrosswordKeyboard
          onLetter={board.typeLetter}
          onErase={board.backspace}
        />
      </Rows>
    </>
  );
}

function Rows({ children }: { readonly children: ReactNode }) {
  return (
    <View
      style={{
        alignSelf: "center",
        width: "100%",
        maxWidth: 350,
        gap: spacing[2],
        marginTop: spacing[2],
      }}
    >
      {children}
    </View>
  );
}

// No focus follows the caret here, so a reader has to be told where it went.
function useCaretAnnouncement(
  { clues, entries, selected, direction, size }: CrosswordPlayState,
  wrong: ReadonlySet<number>,
): void {
  const clue = clueBarText(clues, selected, direction, size);
  const cell =
    selected === null
      ? null
      : crosswordCellLabel(selected, size, {
          blocked: false,
          value: entries[selected] ?? null,
          wrong: wrong.has(selected),
        });
  const [said, setSaid] = useState({ cell, clue, text: null as string | null });

  if (said.cell !== cell || said.clue !== clue) {
    setSaid({
      cell,
      clue,
      text:
        cell === null || clue === null || said.clue === clue
          ? cell
          : `${cell}. ${clue}`,
    });
  }

  useAnnouncement(said.text);
}
