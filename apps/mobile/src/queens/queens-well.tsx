import type { QueensSize } from "@miolos/core";
import type { QueensBoardState } from "@miolos/play/queens/use-queens-board";

import { BoardWell } from "../play/board-well";
import { cellBox, QueensBoard, QueensSkeleton } from "./queens-board";

export const queensPending = (size: QueensSize) => ({
  game: "queens" as const,
  cellBox: cellBox(size),
  children: (side: number) => <QueensSkeleton size={size} side={side} />,
});

export function QueensWell({
  board,
  glowing,
}: {
  readonly board: QueensBoardState;
  readonly glowing: boolean;
}) {
  return (
    <BoardWell game="queens" cellBox={cellBox(board.state.size)}>
      {(side) => <QueensBoard board={board} side={side} glowing={glowing} />}
    </BoardWell>
  );
}
