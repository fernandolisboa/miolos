"use client";

import { SUDOKU_VARIANTS, type SudokuVariant } from "@miolos/games/sudoku";
import {
  DEFAULT_FREE_PLAY_LEVEL,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import { levelChoice, variantChoice } from "@miolos/play/free-play/choice";
import {
  useFreeSudoku,
  type FreeSudokuDeps,
} from "@miolos/play/free-play/use-free-sudoku";
import { useFreeSudokuBoard } from "@miolos/play/free-play/use-free-sudoku-board";
import { messages } from "@miolos/play/i18n";
import { mergedGrid } from "@miolos/play/sudoku/engine";
import { useId, useMemo, useState } from "react";

import { BoardCard } from "../play/board-card";
import { Board, BoardSkeleton } from "../sudoku/board";
import { Keypad, KeypadSkeleton } from "../sudoku/keypad";
import boardStyles from "../sudoku/sudoku-board.module.css";
import { EndingStage } from "../play/ending-stage";
import { FreePlayChrome } from "./chrome";
import { FreePlayErrorCard } from "./error-card";
import { GeneratingNote } from "./generating-note";
import { boardHost } from "./hosted-board";
import { FreePlaySolvedCard } from "./solved-card";
import { PLAIN_LOOK, sudokuLook } from "./sudoku-layout";
import { VariantMenu } from "./variant-menu";
import { VariantTrigger } from "./variant-trigger";

const copy = messages.games.sudoku.play;

const variantCopy = messages.freePlay.sudokuVariant;

const useHostedSudoku = boardHost(useFreeSudokuBoard);

export function SudokuFreeScreen({ deps }: { readonly deps?: FreeSudokuDeps }) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const [variant, setVariant] = useState<SudokuVariant>("classic");
  const input = useMemo(() => ({ level, variant }), [level, variant]);
  const { phase, regenerate } = useFreeSudoku(input, deps);
  const { current, host } = useHostedSudoku(phase);
  const board = current?.board;
  const layout = current?.puzzle.layout;
  const look = useMemo(
    () => (layout === undefined ? undefined : sudokuLook(layout)),
    [layout],
  );
  const menuId = useId();
  const variantPick = variantChoice(
    SUDOKU_VARIANTS,
    variantCopy,
    variant,
    setVariant,
  );
  const choices = [levelChoice(level, setLevel)];
  const rules = variantCopy.rules[variant];
  const picker = (
    <>
      <VariantTrigger name={variantCopy[variant]} menuId={menuId} />
      <VariantMenu id={menuId} choice={variantPick} rules={rules} />
    </>
  );

  return (
    <>
      {host}
      <EndingStage
        over={board?.state.status === "solved"}
        won
        ending={() => (
          <FreePlaySolvedCard
            game="sudoku"
            choices={[...choices, variantPick]}
            onAgain={regenerate}
          />
        )}
      >
        <FreePlayChrome
          game="sudoku"
          pageModifier={boardStyles.pageSudoku ?? ""}
          choices={choices}
          picker={picker}
          rules={rules}
          state={
            board === undefined
              ? { kind: phase.kind === "failed" ? "error" : "generating" }
              : {
                  kind: "playing",
                  readouts: {
                    progressShort: copy.progressShort(
                      messages.freePlay.level[level],
                      board.filled,
                      board.total,
                    ),
                    progressLong: copy.progressLong(board.filled, board.total),
                    hint: board.hint,
                    ...board.input.edits,
                  },
                }
          }
        >
          {current !== null ? (
            <BoardCard
              below={
                <Keypad
                  lock={current.board.input.lock}
                  grid={mergedGrid(
                    current.board.state.givens,
                    current.board.state.entries,
                  )}
                  noting={current.board.state.noting}
                  onToggleNoting={current.board.input.toggleNoting}
                />
              }
            >
              <Board
                layout={current.board.state.layout}
                look={look}
                givens={current.board.state.givens}
                solution={current.puzzle.solution}
                entries={current.board.state.entries}
                mistakes={current.board.state.mistakes}
                notes={current.board.state.notes}
                selected={current.board.state.selected}
                locked={current.board.input.lock.locked}
                violating={current.board.state.violating}
                hintIndex={current.board.state.hint.lastIndex}
                spotlight={current.board.state.hint.spotlight}
                onSelect={current.board.input.selectCell}
                onMove={current.board.input.moveSelection}
                onDigit={current.board.input.enterDigit}
                onNote={current.board.input.toggleNote}
                onToggleNoting={current.board.input.toggleNoting}
                onClear={current.board.input.clearCell}
                onTapCell={current.board.input.lock.tapCell}
              />
            </BoardCard>
          ) : phase.kind === "failed" ? (
            <FreePlayErrorCard onRetry={regenerate} />
          ) : (
            <GeneratingBoard plain={variant === "irregular"} />
          )}
        </FreePlayChrome>
      </EndingStage>
    </>
  );
}

function GeneratingBoard({ plain }: { readonly plain: boolean }) {
  return (
    <BoardCard
      placeholder
      below={<KeypadSkeleton />}
      overlay={<GeneratingNote />}
    >
      <BoardSkeleton look={plain ? PLAIN_LOOK : undefined} />
    </BoardCard>
  );
}
