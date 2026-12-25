import { formatElapsed } from "../i18n";
import { minesweeperFreeMessages } from "../minesweeper/free-messages";
import type { BestTime } from "./minesweeper-store";

const copy = minesweeperFreeMessages.best;

export function bestTimeLine(
  bestTime: BestTime | null,
): { readonly isNew: boolean; readonly text: string } | null {
  if (bestTime?.isNew === true) {
    return { isNew: true, text: copy.isNew };
  }
  if (bestTime?.best == null) {
    return null;
  }
  return {
    isNew: false,
    text: copy.line(formatElapsed(bestTime.best * 1000)),
  };
}
