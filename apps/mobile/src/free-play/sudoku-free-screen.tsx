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
import { boardKey } from "@miolos/play/free-play/use-free-generation";
import {
  useFreeSudoku,
  type FreeSudokuDeps,
  type FreeSudokuPuzzle,
} from "@miolos/play/free-play/use-free-sudoku";
import { useFreeSudokuBoard } from "@miolos/play/free-play/use-free-sudoku-board";
import { messages } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import { useMemo, useState, type ReactNode } from "react";

import { useBoardHaptics } from "../play/board-haptics";
import { BoardWell } from "../play/board-well";
import { EndingStage } from "../play/ending-stage";
import { GeneratingNote } from "../play/generating-note";
import { PlayFrame } from "../play/play-frame";
import { cellBox } from "../sudoku/geometry";
import { Keypad, KEYPAD_HEIGHT, KeypadSkeleton } from "../sudoku/keypad";
import { SudokuBoard, SudokuSkeleton } from "../sudoku/sudoku-board";
import { FreePlayErrorCard } from "./error-card";
import { generateSudokuOffThread } from "./off-thread";
import { FreePlaySolvedCard } from "./solved-card";
import { VariantPicker } from "./variant-picker";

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
  const choices = [levelChoice(level, setLevel)];
  const variantPick = variantChoice(
    SUDOKU_VARIANTS,
    variantCopy,
    variant,
    setVariant,
  );
  const rules = variantCopy.rules[variant];
  const picker = (
    <VariantPicker game="sudoku" choice={variantPick} rules={rules} />
  );
  const plain = variant === "irregular";

  if (phase.kind === "ready") {
    return (
      <SudokuFreeBoard
        key={boardKey(phase)}
        level={level}
        choices={choices}
        variantPick={variantPick}
        picker={picker}
        rules={rules}
        plain={plain}
        puzzle={phase.puzzle}
        onNext={regenerate}
      />
    );
  }

  const failed = phase.kind === "failed";

  return (
    <PlayFrame
      game="sudoku"
      choices={choices}
      picker={picker}
      rules={rules}
      state={{ kind: failed ? "error" : "generating" }}
    >
      {failed ? (
        <FreePlayErrorCard game="sudoku" onRetry={regenerate} />
      ) : (
        <BoardWell
          game="sudoku"
          below={<KeypadSkeleton />}
          belowHeight={BELOW}
          cellBox={cellBox(plain)}
          overlay={<GeneratingNote />}
        >
          {(side) => <SudokuSkeleton side={side} plain={plain} />}
        </BoardWell>
      )}
    </PlayFrame>
  );
}

function SudokuFreeBoard({
  level,
  choices,
  variantPick,
  picker,
  rules,
  plain,
  puzzle,
  onNext,
}: {
  readonly level: FreePlayLevel;
  readonly choices: readonly Choice[];
  readonly variantPick: Choice;
  readonly picker: ReactNode;
  readonly rules: string;
  readonly plain: boolean;
  readonly puzzle: FreeSudokuPuzzle;
  readonly onNext: () => void;
}) {
  const { state, input, writeDigit, eraseCell, hint, filled, total } =
    useFreeSudokuBoard(puzzle);
  useBoardHaptics(state);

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
      {(glowing) => (
        <PlayFrame
          game="sudoku"
          choices={choices}
          picker={picker}
          rules={rules}
          state={{
            kind: "playing",
            readouts: {
              progress: messages.games.sudoku.play.progressShort(
                messages.freePlay.level[level],
                filled,
                total,
              ),
              hint,
              ...input.edits,
            },
          }}
        >
          <BoardWell
            game="sudoku"
            below={<Keypad input={input} state={state} />}
            belowHeight={BELOW}
            cellBox={cellBox(plain)}
          >
            {(side) => (
              <SudokuBoard
                state={state}
                input={input}
                writeDigit={writeDigit}
                eraseCell={eraseCell}
                side={side}
                glowing={glowing}
                solution={puzzle.solution}
              />
            )}
          </BoardWell>
        </PlayFrame>
      )}
    </EndingStage>
  );
}
