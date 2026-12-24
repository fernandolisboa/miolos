"use client";

import { SUDOKU_VARIANTS, type SudokuVariant } from "@miolos/games/sudoku";
import {
  DEFAULT_FREE_PLAY_LEVEL,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import {
  levelChoice,
  variantChoice,
  type Choice,
} from "@miolos/play/free-play/choice";
import {
  useFreeSudoku,
  type FreeSudokuDeps,
  type FreeSudokuPuzzle,
} from "@miolos/play/free-play/use-free-sudoku";
import { useFreeSudokuBoard } from "@miolos/play/free-play/use-free-sudoku-board";
import { boardKey } from "@miolos/play/free-play/use-free-generation";
import { messages } from "@miolos/play/i18n";
import { mergedGrid } from "@miolos/play/sudoku/engine";
import { useId, useMemo, useState, type ReactNode } from "react";

import { BoardCard } from "../play/board-card";
import { Board, BoardSkeleton } from "../sudoku/board";
import { Keypad, KeypadSkeleton } from "../sudoku/keypad";
import boardStyles from "../sudoku/sudoku-board.module.css";
import { EndingStage } from "../play/ending-stage";
import { FreePlayChrome } from "./chrome";
import { FreePlayErrorCard } from "./error-card";
import { GeneratingNote } from "./generating-note";
import { FreePlaySolvedCard } from "./solved-card";
import { PLAIN_LOOK, sudokuLook } from "./sudoku-layout";
import { VariantMenu } from "./variant-menu";
import { VariantTrigger } from "./variant-trigger";

const copy = messages.games.sudoku.play;

const variantCopy = messages.freePlay.sudokuVariant;

export function SudokuFreeScreen({ deps }: { readonly deps?: FreeSudokuDeps }) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const [variant, setVariant] = useState<SudokuVariant>("classic");
  const input = useMemo(() => ({ level, variant }), [level, variant]);
  const { phase, regenerate } = useFreeSudoku(input, deps);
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

  if (phase.kind === "ready") {
    return (
      <SudokuFreeBoard
        key={boardKey(phase)}
        level={level}
        choices={choices}
        variantPick={variantPick}
        picker={picker}
        rules={rules}
        puzzle={phase.puzzle}
        onNext={regenerate}
      />
    );
  }

  return (
    <FreePlayChrome
      game="sudoku"
      pageModifier={boardStyles.pageSudoku ?? ""}
      choices={choices}
      picker={picker}
      rules={rules}
      state={{ kind: phase.kind === "failed" ? "error" : "generating" }}
    >
      {phase.kind === "failed" ? (
        <FreePlayErrorCard onRetry={regenerate} />
      ) : (
        <GeneratingBoard plain={variant === "irregular"} />
      )}
    </FreePlayChrome>
  );
}

function SudokuFreeBoard({
  level,
  choices,
  variantPick,
  picker,
  rules,
  puzzle,
  onNext,
}: {
  readonly level: FreePlayLevel;
  readonly choices: readonly Choice[];
  readonly variantPick: Choice;
  readonly picker: ReactNode;
  readonly rules: string;
  readonly puzzle: FreeSudokuPuzzle;
  readonly onNext: () => void;
}) {
  const { state, input, hint, filled, total } = useFreeSudokuBoard(puzzle);
  const look = useMemo(() => sudokuLook(puzzle.layout), [puzzle.layout]);

  return (
    <EndingStage
      over={state.status === "solved"}
      won
      ending={() => (
        <FreePlaySolvedCard
          game="sudoku"
          choices={[...choices, variantPick]}
          onAgain={onNext}
        />
      )}
    >
      <FreePlayChrome
        game="sudoku"
        pageModifier={boardStyles.pageSudoku ?? ""}
        choices={choices}
        picker={picker}
        rules={rules}
        state={{
          kind: "playing",
          readouts: {
            progressShort: copy.progressShort(
              messages.freePlay.level[level],
              filled,
              total,
            ),
            progressLong: copy.progressLong(filled, total),
            hint,
            ...input.edits,
          },
        }}
      >
        <BoardCard
          below={
            <Keypad
              lock={input.lock}
              grid={mergedGrid(state.givens, state.entries)}
              noting={state.noting}
              onToggleNoting={input.toggleNoting}
            />
          }
        >
          <Board
            layout={state.layout}
            look={look}
            givens={state.givens}
            solution={puzzle.solution}
            entries={state.entries}
            mistakes={state.mistakes}
            notes={state.notes}
            selected={state.selected}
            locked={input.lock.locked}
            violating={state.violating}
            hintIndex={state.hint.lastIndex}
            spotlight={state.hint.spotlight}
            onSelect={input.selectCell}
            onMove={input.moveSelection}
            onDigit={input.enterDigit}
            onNote={input.toggleNote}
            onToggleNoting={input.toggleNoting}
            onClear={input.clearCell}
            onTapCell={input.lock.tapCell}
          />
        </BoardCard>
      </FreePlayChrome>
    </EndingStage>
  );
}

function GeneratingBoard({ plain }: { readonly plain: boolean }) {
  return (
    <>
      <BoardCard
        placeholder
        below={<KeypadSkeleton />}
        overlay={<GeneratingNote />}
      >
        <BoardSkeleton look={plain ? PLAIN_LOOK : undefined} />
      </BoardCard>
    </>
  );
}
