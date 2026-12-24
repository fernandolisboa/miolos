import { messages } from "../i18n";
import { hintReadout } from "../play/hint-readout";
import { queensHintExplanation } from "./hint";
import type { QueensBoardState } from "./use-queens-board";

const copy = messages.games.queens.play;

export function queensReadouts({
  state,
  placed,
  hintReady,
  revealHint,
  edits,
}: QueensBoardState) {
  const { size, hint } = state;
  return {
    progressShort: copy.progressShort(size, placed, size),
    progressLong: copy.progressLong(placed, size),
    hint: {
      ...hintReadout(hint, queensHintExplanation(size, hint.reason)),
      ready: hintReady,
      onReveal: revealHint,
    },
    ...edits,
  };
}
