import { messages } from "../i18n";
import { hintReadout } from "../play/hint-readout";
import { queensHintExplanation } from "./hint";
import type { QueensBoardState } from "./use-queens-board";

const copy = messages.games.queens.play;

export function queensReadouts(board: QueensBoardState) {
  const { placed, edits } = board;
  const { size, hint } = board.state;
  return {
    progressShort: copy.progressShort(size, placed, size),
    progressLong: copy.progressLong(placed, size),
    hint: hintReadout(hint, queensHintExplanation(size, hint.reason), board),
    ...edits,
  };
}
