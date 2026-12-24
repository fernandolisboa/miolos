import { sudokuLayoutMarks } from "@miolos/play/free-play/sudoku-layout";
import { useWrongCells } from "@miolos/play/play/use-wrong-cells";
import { useSettings } from "@miolos/play/settings/settings";
import {
  asDigit,
  mergedGrid,
  playableGivens,
} from "@miolos/play/sudoku/engine";
import { boardHighlights } from "@miolos/play/sudoku/highlights";
import { noteDigits } from "@miolos/play/sudoku/notes";
import type { SudokuDigit, SudokuPlayState } from "@miolos/play/sudoku/state";
import type { SudokuInput } from "@miolos/play/sudoku/use-sudoku-input";
import { useCallback, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { CARD_EDGE } from "../play/board-well";
import { SkeletonCell } from "../play/cell-parts";
import { useWinWave } from "../play/win-wave";
import { alpha, useTheme } from "../theme";
import { boxRules, LINE, regionBorders, sudokuGrid } from "./geometry";
import { SudokuCell } from "./sudoku-cell";

const CELLS = Array.from({ length: 81 }, (_unused, index) => ({
  x: index % 9,
  y: Math.floor(index / 9),
}));

const clamp = (low: number, size: number, high: number) =>
  Math.min(high, Math.max(low, size));

export function SudokuBoard({
  state,
  input,
  writeDigit,
  eraseCell,
  side,
  glowing,
  solution,
}: {
  readonly state: SudokuPlayState;
  readonly input: SudokuInput;
  readonly writeDigit: (index: number, digit: SudokuDigit) => void;
  readonly eraseCell: (index: number) => void;
  readonly side: number;
  readonly glowing: boolean;
  readonly solution: readonly SudokuDigit[];
}) {
  const { givens, layout, entries, notes, selected, hint } = state;
  const {
    selectCell,
    lock: { tapCell, locked },
  } = input;
  const { highlightSelection } = useSettings().games.sudoku;
  const marks = useMemo(() => sudokuLayoutMarks(layout), [layout]);
  const plain = marks?.boxes === false;
  const { cell, boxOf } = useMemo(() => sudokuGrid(side, plain), [side, plain]);
  const lines = useMemo(
    () => (marks && plain ? regionBorders(side, marks.cells) : boxRules(side)),
    [side, plain, marks],
  );
  const playable = useMemo(() => playableGivens(givens), [givens]);
  const wrong = useWrongCells(
    "sudoku",
    solution,
    playable,
    entries,
    state.mistakes,
  );
  const grid = mergedGrid(givens, entries);
  const { highlights, noted } = boardHighlights({
    grid,
    layout,
    selected,
    locked,
    spotlight: hint.spotlight,
    enabled: highlightSelection,
  });
  const delays = useWinWave({ glowing, cells: CELLS, painted: null, selected });
  const card = side + CARD_EDGE;

  const tap = useCallback(
    (index: number) => {
      selectCell(index);
      tapCell(index);
    },
    [selectCell, tapCell],
  );

  return (
    <View style={{ width: side, height: side }}>
      <Lines side={side} path={lines} />
      {grid.map((digit, index) => {
        const { left, top } = boxOf(index);
        const given = givens[index] !== 0;
        const mask = notes[index] ?? 0;
        const mark = marks?.cells[index];
        return (
          <SudokuCell
            key={index}
            index={index}
            left={left}
            top={top}
            size={cell}
            fontSize={clamp(14, card * 0.051, 28)}
            noteSize={clamp(8, card * 0.026, 13)}
            given={given}
            value={asDigit(digit)}
            invalid={state.violating.has(index)}
            wrong={wrong.has(index)}
            hinted={hint.lastIndex === index}
            selected={selected === index}
            highlight={highlights.get(index) ?? null}
            notes={mask}
            noteMatch={
              noted !== null && noteDigits(mask).includes(noted) ? noted : null
            }
            noting={!given && state.noting}
            where={mark?.where}
            main={mark?.diagonalMain === true}
            anti={mark?.diagonalAnti === true}
            glowDelay={delays?.[index] ?? null}
            onTap={tap}
            onWrite={writeDigit}
            onErase={eraseCell}
          />
        );
      })}
    </View>
  );
}

export function SudokuSkeleton({
  side,
  plain,
}: {
  readonly side: number;
  readonly plain: boolean;
}) {
  const { cell, boxOf } = sudokuGrid(side, plain);

  return (
    <View style={{ width: side, height: side }}>
      {plain ? null : <Lines side={side} path={boxRules(side)} />}
      {CELLS.map((_, index) => {
        const { left, top } = boxOf(index);
        return <SkeletonCell key={index} left={left} top={top} size={cell} />;
      })}
    </View>
  );
}

function Lines({
  side,
  path,
}: {
  readonly side: number;
  readonly path: string;
}) {
  const { palette } = useTheme();

  return (
    <Svg width={side} height={side} style={StyleSheet.absoluteFill}>
      <Path
        testID="board-lines"
        d={path}
        fill="none"
        stroke={alpha(palette.ink, 0.5)}
        strokeWidth={LINE}
      />
    </Svg>
  );
}
