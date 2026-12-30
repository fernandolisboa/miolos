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
import { useId, useMemo, useState } from "react";

import { BoardCard } from "../play/board-card";
import { BoardSkeleton } from "../sudoku/board";
import { BoardPanel } from "../sudoku/board-panel";
import { KeypadSkeleton } from "../sudoku/keypad";
import boardStyles from "../sudoku/sudoku-board.module.css";
import { FreeBoardFrame } from "./board-frame";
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
  const generation = useFreeSudoku(input, deps);
  const { current, host } = useHostedSudoku(generation.phase);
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
      <FreeBoardFrame
        game="sudoku"
        pageModifier={boardStyles.pageSudoku ?? ""}
        choices={choices}
        picker={picker}
        rules={rules}
        generation={generation}
        readouts={
          board === undefined
            ? null
            : {
                progressShort: copy.progressShort(
                  messages.freePlay.level[level],
                  board.filled,
                  board.total,
                ),
                progressLong: copy.progressLong(board.filled, board.total),
                hint: board.hint,
                ...board.input.edits,
              }
        }
        over={board?.state.status === "solved"}
        ending={() => (
          <FreePlaySolvedCard
            game="sudoku"
            choices={[...choices, variantPick]}
            onAgain={generation.regenerate}
          />
        )}
        skeleton={<GeneratingBoard plain={variant === "irregular"} />}
      >
        {current !== null && (
          <BoardPanel
            state={current.board.state}
            input={current.board.input}
            solution={current.puzzle.solution}
            look={look}
          />
        )}
      </FreeBoardFrame>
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
