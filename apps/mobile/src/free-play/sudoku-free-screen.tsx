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

import { useBoardHaptics } from "../play/board-haptics";
import { BoardWell } from "../play/board-well";
import { EndingStage } from "../play/ending-stage";
import { PlayFrame } from "../play/play-frame";
import { cellBox } from "../sudoku/geometry";
import { Keypad, KEYPAD_HEIGHT, KeypadSkeleton } from "../sudoku/keypad";
import { SudokuBoard, SudokuSkeleton } from "../sudoku/sudoku-board";
import type { OwnedRules } from "../ui/play-title";
import { RulesSheet } from "../ui/rules-sheet";
import { generateSudokuOffThread, stopSudokuOffThread } from "./off-thread";
import { PendingBoard } from "./pending-board";
import { FreePlaySolvedCard } from "./solved-card";
import { VariantSheet, VariantTrigger } from "./variant-picker";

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
  const [sheet, setSheet] = useState<"variant" | "rules" | null>(null);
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
  const rules = variantCopy.rules[variant];
  const plain = variant === "irregular";
  const ownedRules = {
    open: sheet === "rules",
    onOpen: () => {
      setSheet("rules");
    },
  };
  const closeSheet = () => {
    setSheet(null);
  };
  const picker = (
    <VariantTrigger
      name={choiceLabel(variantPick)}
      open={sheet === "variant"}
      onPress={() => {
        setSheet("variant");
      }}
    />
  );

  return (
    <>
      {phase.kind === "ready" ? (
        <SudokuFreeBoard
          key={boardKey(phase)}
          choices={choices}
          variantPick={variantPick}
          picker={picker}
          rules={ownedRules}
          puzzle={phase.puzzle}
          onNext={regenerate}
        />
      ) : (
        <PendingBoard
          game="sudoku"
          choices={choices}
          picker={picker}
          rules={ownedRules}
          failed={phase.kind === "failed"}
          onRetry={regenerate}
          below={<KeypadSkeleton />}
          belowHeight={BELOW}
          cellBox={cellBox(plain)}
        >
          {(side) => <SudokuSkeleton side={side} plain={plain} />}
        </PendingBoard>
      )}
      <VariantSheet
        game="sudoku"
        choice={variantPick}
        rules={rules}
        visible={sheet === "variant"}
        onClose={closeSheet}
      />
      <RulesSheet
        visible={sheet === "rules"}
        text={rules}
        accent="sudoku"
        onClose={closeSheet}
      />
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
                choiceLabel(choices[0]),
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
        </PlayFrame>
      )}
    </EndingStage>
  );
}
