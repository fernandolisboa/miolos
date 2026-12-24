import { BINAIRO_SIZE, type BinairoGrid } from "@miolos/games/binairo";
import type { CellValue } from "@miolos/play/binairo/state";
import { messages } from "@miolos/play/i18n";
import type { BinaryMark } from "@miolos/play/play/binary-grid";
import type { Press } from "@miolos/play/play/brush";
import type { MistakeState } from "@miolos/play/play/mistakes";
import { memo } from "react";

import spotlightStyles from "../play/spotlight.module.css";
import {
  cellProps,
  useBinaryBoard,
  type CellWiring,
} from "../play/use-binary-board";
import { useWrongCells } from "@miolos/play/play/use-wrong-cells";
import { WrongMark } from "../play/wrong-mark";
import styles from "./binairo-screen.module.css";

const copy = messages.games.binairo.play;

const KEYS: ReadonlyMap<string, BinaryMark | null> = new Map([
  ["0", 0],
  ["1", 1],
  ["Backspace", null],
  ["Delete", null],
]);

export function Grid({
  givens,
  solution,
  entries,
  mistakes,
  violating,
  selected,
  hintIndex,
  spotlight,
  painting,
  onSelect,
  onMove,
  onTap,
  onStrokeStart,
  onPaintOver,
  onEnterValue,
  onClear,
}: {
  readonly givens: BinairoGrid;
  readonly solution: readonly BinaryMark[] | null;
  readonly entries: readonly CellValue[];
  readonly mistakes: MistakeState;
  readonly violating: ReadonlySet<number>;
  readonly selected: number | null;
  readonly hintIndex: number | null;
  readonly spotlight: readonly number[];
  readonly painting: boolean;
  readonly onSelect: (index: number) => void;
  readonly onMove: (rows: number, columns: number) => void;
  readonly onTap: (index: number, press: Press) => void;
  readonly onStrokeStart: (index: number, press: Press) => void;
  readonly onPaintOver: (index: number) => void;
  readonly onEnterValue: (value: BinaryMark) => void;
  readonly onClear: () => void;
}) {
  const board = useBinaryBoard({
    size: BINAIRO_SIZE,
    selected,
    painting,
    keys: KEYS,
    onTap,
    onStrokeStart,
    onPaintOver,
    onMove,
    onEnterValue,
    onClear,
  });
  const wrong = useWrongCells("binairo", solution, givens, entries, mistakes);

  return (
    <div
      {...board.boardProps}
      className={styles.grid}
      role="group"
      aria-label={copy.boardAria}
    >
      {givens.map((given, index) => (
        <Cell
          key={index}
          index={index}
          given={given}
          value={entries[index] ?? null}
          invalid={violating.has(index)}
          wrong={wrong.has(index)}
          hinted={hintIndex === index}
          spotlit={spotlight.includes(index)}
          selected={selected === index}
          tabbable={board.tabbable === index}
          onCellFocus={onSelect}
          onCellClick={board.onCellClick}
        />
      ))}
    </div>
  );
}

const Cell = memo(function Cell({
  index,
  given,
  value,
  invalid,
  wrong,
  hinted,
  spotlit,
  selected,
  tabbable,
  onCellFocus,
  onCellClick,
}: {
  readonly given: CellValue;
  readonly value: CellValue;
  readonly invalid: boolean;
  readonly wrong: boolean;
  readonly hinted: boolean;
  readonly spotlit: boolean;
  readonly selected: boolean;
} & CellWiring) {
  const row = Math.floor(index / BINAIRO_SIZE) + 1;
  const column = (index % BINAIRO_SIZE) + 1;
  const tint = spotlit ? ` ${spotlightStyles.spotlit}` : "";
  const caret = selected ? ` ${styles.cellSelected}` : "";
  const handlers = cellProps({ index, tabbable, onCellFocus, onCellClick });
  if (given !== null) {
    return (
      <button
        type="button"
        className={`${styles.cell} ${styles.cellGiven}${tint}${caret}`}
        aria-disabled="true"
        aria-label={copy.cellGivenAria(row, column, given)}
        {...handlers}
      >
        {given}
      </button>
    );
  }
  const label = invalid
    ? copy.cellInvalidAria(row, column, value)
    : copy.cellAria(row, column, value);
  return (
    <button
      type="button"
      className={`${cellClassName(value, invalid, hinted)}${tint}${caret}`}
      aria-label={wrong ? messages.play.wrongCell(label) : label}
      {...handlers}
    >
      {value}
      {wrong ? <WrongMark /> : null}
    </button>
  );
});

function cellClassName(
  value: CellValue,
  invalid: boolean,
  hinted: boolean,
): string {
  if (invalid) {
    return `${styles.cell} ${styles.cellViolating}`;
  }
  if (hinted) {
    return `${styles.cell} ${styles.cellHinted}`;
  }
  return `${styles.cell}${value === null ? "" : ` ${styles.cellEntered}`}`;
}
