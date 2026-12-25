import type { BinaryCellValue } from "@miolos/play/play/binary-grid";
import type { Press } from "@miolos/play/play/brush";
import type { BinaryGridControls } from "@miolos/play/play/use-binary-grid-controls";
import type { StrokeControls } from "@miolos/play/play/use-stroke-controls";
import { useCallback, useEffect, useRef } from "react";

import { useBoardTouch } from "./board-touch";

export function useStrokeCells({
  entries,
  controls,
  painting,
  straight,
  fillMark = 1,
  cellAt,
}: {
  readonly entries: readonly (number | null)[];
  readonly controls: StrokeControls &
    Pick<BinaryGridControls, "selectCell" | "enterValue" | "clearCell"> & {
      readonly tapCell: (index: number, press: Press) => void;
    };
  readonly painting: boolean;
  readonly straight?: number | undefined;
  readonly fillMark?: number;
  readonly cellAt: (x: number, y: number) => number | null;
}) {
  const { selectCell, tapCell, strokeStart, paintOver, enterValue, clearCell } =
    controls;
  const entriesRef = useRef(entries);
  useEffect(() => {
    entriesRef.current = entries;
  });

  // Selecting first puts the written cell in the undo step, as the site's focus does.
  const tap = useCallback(
    (index: number, press: Press) => {
      selectCell(index);
      tapCell(index, press);
    },
    [selectCell, tapCell],
  );
  const start = useCallback(
    (index: number, press: Press) => {
      selectCell(index);
      strokeStart(index, press);
    },
    [selectCell, strokeStart],
  );
  const activate = useCallback(
    (index: number) => {
      tap(index, "tap");
    },
    [tap],
  );
  const write = useCallback(
    (index: number, value: BinaryCellValue) => {
      const mark = value === 1 ? fillMark : value;
      if ((entriesRef.current[index] ?? null) === mark) {
        return;
      }
      selectCell(index);
      if (value === null) {
        clearCell();
      } else {
        enterValue(value);
      }
    },
    [selectCell, clearCell, enterValue, fillMark],
  );

  const touch = useBoardTouch({
    cellAt,
    painting,
    straight,
    onTap: tap,
    onStrokeStart: start,
    onPaintOver: paintOver,
    onStrokeEnd: selectCell,
  });

  return { ...touch, activate, write };
}
