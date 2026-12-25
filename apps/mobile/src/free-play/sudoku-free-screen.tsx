import { SUDOKU_VARIANTS, type SudokuVariant } from "@miolos/games/sudoku";
import {
  DEFAULT_FREE_PLAY_LEVEL,
  type FreePlayLevel,
} from "@miolos/play/free-play/catalog";
import {
  choiceLabel,
  levelChoice,
  variantChoice,
  type Choice,
} from "@miolos/play/free-play/choice";
import { isBoxLayout } from "@miolos/play/free-play/sudoku-layout";
import { boardKey } from "@miolos/play/free-play/use-free-generation";
import {
  useFreeSudoku,
  type FreeSudokuDeps,
  type FreeSudokuPuzzle,
} from "@miolos/play/free-play/use-free-sudoku";
import { useFreeSudokuBoard } from "@miolos/play/free-play/use-free-sudoku-board";
import { messages } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { BoardWell } from "../play/board-well";
import { cellBox } from "../sudoku/geometry";
import { Keypad, KEYPAD_HEIGHT, KeypadSkeleton } from "../sudoku/keypad";
import { SudokuBoard, SudokuSkeleton } from "../sudoku/sudoku-board";
import type { OwnedRules } from "../ui/play-title";
import { FreeBoard } from "./free-board";
import { generateSudokuOffThread, stopSudokuOffThread } from "./off-thread";
import { PendingBoard } from "./pending-board";
import { useVariantSheets } from "./variant-picker";

const OFF_THREAD: FreeSudokuDeps = { generate: generateSudokuOffThread };
const BELOW = spacing[4] + KEYPAD_HEIGHT;

const variantCopy = messages.freePlay.sudokuVariant;

export function SudokuFreeScreen({
  deps = OFF_THREAD,
}: {
  readonly deps?: FreeSudokuDeps;
}) {
  const [level, setLevel] = useState<FreePlayLevel>(DEFAULT_FREE_PLAY_LEVEL);
  const [variant, setVariant] = useState<SudokuVariant>("classic");
  const input = useMemo(() => ({ level, variant }), [level, variant]);
  const { phase, regenerate } = useFreeSudoku(input, deps);
  useEffect(() => stopSudokuOffThread, []);

  const choices = [levelChoice(level, setLevel)] as const;
  const variantPick = variantChoice(
    SUDOKU_VARIANTS,
    variantCopy,
    variant,
    setVariant,
  );
  const { frame, sheets } = useVariantSheets({
    game: "sudoku",
    choice: variantPick,
    rules: variantCopy.rules[variant],
  });
  const plain = variant === "irregular";

  return (
    <>
      {phase.kind === "ready" ? (
        <SudokuFreeBoard
          key={boardKey(phase)}
          choices={choices}
          variantPick={variantPick}
          {...frame}
          puzzle={phase.puzzle}
          onNext={regenerate}
        />
      ) : (
        <PendingBoard
          game="sudoku"
          choices={choices}
          {...frame}
          failed={phase.kind === "failed"}
          onRetry={regenerate}
          below={<KeypadSkeleton />}
          belowHeight={BELOW}
          cellBox={cellBox(plain)}
        >
          {(side) => <SudokuSkeleton side={side} plain={plain} />}
        </PendingBoard>
      )}
      {sheets}
    </>
  );
}

function SudokuFreeBoard({
  choices,
  variantPick,
  picker,
  rules,
  puzzle,
  onNext,
}: {
  readonly choices: readonly [level: Choice];
  readonly variantPick: Choice;
  readonly picker: ReactNode;
  readonly rules: OwnedRules;
  readonly puzzle: FreeSudokuPuzzle;
  readonly onNext: () => void;
}) {
  const { state, input, hint, filled, total } = useFreeSudokuBoard(puzzle);

  return (
    <FreeBoard
      game="sudoku"
      choices={choices}
      solvedChoices={[...choices, variantPick]}
      picker={picker}
      rules={rules}
      state={state}
      readouts={{
        progress: messages.games.sudoku.play.progressShort(
          choiceLabel(choices[0]),
          filled,
          total,
        ),
        hint,
        ...input.edits,
      }}
      onNext={onNext}
    >
      {(glowing) => (
        <BoardWell
          game="sudoku"
          below={<Keypad input={input} state={state} />}
          belowHeight={BELOW}
          cellBox={cellBox(!isBoxLayout(puzzle.layout))}
        >
          {(side) => (
            <SudokuBoard
              state={state}
              input={input}
              side={side}
              glowing={glowing}
              solution={puzzle.solution}
            />
          )}
        </BoardWell>
      )}
    </FreeBoard>
  );
}
