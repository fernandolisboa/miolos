"use client";

import { SUDOKU_VARIANTS, type SudokuVariant } from "@miolos/games/sudoku";
import {
  DEFAULT_FREE_PLAY_LEVEL,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import { levelChoice, type Choice } from "@miolos/play/free-play/choice";
import { namedHint } from "@miolos/play/free-play/sudoku-layout";
import {
  useFreeSudoku,
  type FreeSudokuDeps,
  type FreeSudokuPuzzle,
} from "@miolos/play/free-play/use-free-sudoku";
import { boardKey } from "@miolos/play/free-play/use-free-generation";
import { messages } from "@miolos/play/i18n";
import { hintReadout } from "@miolos/play/play/hint-readout";
import { usePlayReducer } from "@miolos/play/play/mistakes";
import { countFilled } from "@miolos/play/play/progress";
import { mergedGrid, playableGivens } from "@miolos/play/sudoku/engine";
import { sudokuHintExplanation } from "@miolos/play/sudoku/hint";
import {
  initSudokuPlayState,
  sudokuMistakes,
  sudokuPlayReducer,
} from "@miolos/play/sudoku/state";
import { useSudokuInput } from "@miolos/play/sudoku/use-sudoku-input";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";

import { BoardCard } from "../play/board-card";
import { Board, BoardSkeleton } from "../sudoku/board";
import { Keypad, KeypadSkeleton } from "../sudoku/keypad";
import boardStyles from "../sudoku/sudoku-board.module.css";
import { EndingStage } from "../play/ending-stage";
import { variantChoice } from "./choice-picker";
import { FreePlayChrome } from "./chrome";
import { FreePlayErrorCard } from "./error-card";
import { GeneratingNote } from "./generating-note";
import { FreePlaySolvedCard } from "./solved-card";
import { PLAIN_LOOK, sudokuLook } from "./sudoku-layout";
import { VariantMenu } from "./variant-menu";
import { VariantTrigger } from "./variant-trigger";

const TOTAL_CELLS = 81;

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
  const mistakeRules = useMemo(
    () => sudokuMistakes(puzzle.solution, puzzle.daily.givens),
    [puzzle],
  );
  const [state, dispatch] = usePlayReducer(
    sudokuPlayReducer,
    puzzle,
    (start) => initSudokuPlayState(start.daily, start.layout),
    mistakeRules,
  );
  const look = useMemo(() => sudokuLook(puzzle.layout), [puzzle.layout]);
  const input = useSudokuInput(state, dispatch, puzzle.solution);

  useEffect(() => {
    dispatch({ type: "restore", record: undefined, now: Date.now() });
  }, [dispatch]);

  const { reason, units } = namedHint(state.hint.reason, puzzle.layout);
  const filled = countFilled(playableGivens(state.givens), state.entries);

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
              TOTAL_CELLS,
            ),
            progressLong: copy.progressLong(filled, TOTAL_CELLS),
            hint: {
              ...hintReadout(state.hint, sudokuHintExplanation(reason, units)),
              ready: input.hintReady,
              onReveal: input.revealHint,
            },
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
