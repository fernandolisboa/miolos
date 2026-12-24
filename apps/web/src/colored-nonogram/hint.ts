import {
  nextColoredStep,
  type ColoredNonogramClues,
  type ColoredNonogramStep,
} from "@miolos/games/colored-nonogram";
import { messages } from "@miolos/play/i18n";
import type { Revealed } from "@miolos/play/play/grid-hint";

import {
  nextPictureHint,
  pictureHintExplanation,
  type PictureHintReason,
} from "../nonogram/hint";
import { coloredCopy, runLabel, toneName } from "./copy";

export type ColoredHintReason = PictureHintReason<ColoredNonogramStep>;

export function nextColoredHint(
  clues: ColoredNonogramClues,
  solution: readonly number[],
  entries: readonly (number | null)[],
): Revealed<number, ColoredHintReason> | null {
  return nextPictureHint(solution, entries, () =>
    nextColoredStep(clues, entries),
  );
}

export function coloredHintExplanation(
  clues: ColoredNonogramClues,
  reason: ColoredHintReason | null,
): string | null {
  return pictureHintExplanation(clues.size, reason, ({ runs, value }) => ({
    runs: runs.map((run) => runLabel(clues.palette, run)),
    mark:
      value === 0
        ? messages.games.nonogram.play.hint.explain.crossed
        : coloredCopy.painted(toneName(clues.palette, value)),
  }));
}
