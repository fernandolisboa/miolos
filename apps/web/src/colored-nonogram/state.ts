import {
  formsColoredClue,
  type ColoredNonogramClues,
} from "@miolos/games/colored-nonogram";
import {
  NO_AUTO_CROSSES,
  type AutoCrosses,
} from "@miolos/play/play/auto-cross";
import {
  binaryGridReducer,
  type BinaryGridRules,
  type BinaryGridState,
} from "@miolos/play/play/binary-grid";
import {
  pressedMark,
  type Press,
  type StrokeEffect,
} from "@miolos/play/play/brush";
import { idleHint } from "@miolos/play/play/hint-state";
import { NO_MISTAKES, type MistakeState } from "@miolos/play/play/mistakes";
import { freshCore } from "@miolos/play/play/play-core";
import { NO_HISTORY, undoable, type UndoHistory } from "@miolos/play/play/undo";

import { lineCrossing, lineCrossModes } from "../nonogram/line-cross";
import {
  painting,
  pictureSettled,
  pictureSnapshot,
  type PictureSnapshot,
} from "../nonogram/paint";
import {
  brushMark,
  type NonogramBrush,
  type NonogramPlayAction,
} from "../nonogram/state";
import { nextColoredHint, type ColoredHintReason } from "./hint";

export interface ColoredNonogramState extends BinaryGridState<
  ColoredHintReason,
  number
> {
  readonly clues: ColoredNonogramClues;
  readonly brush: NonogramBrush;
  readonly tone: number;
  readonly stroke: StrokeEffect<number> | null;
  readonly autoCrossed: AutoCrosses;
  readonly history: UndoHistory<PictureSnapshot<ColoredNonogramState>>;
  readonly mistakes: MistakeState;
}

export type ColoredNonogramAction =
  NonogramPlayAction | { readonly type: "set-tone"; readonly tone: number };

export interface ColoredNonogramBoard {
  readonly date: string;
  readonly clues: ColoredNonogramClues;
  readonly solution: readonly number[];
}

export function initColoredNonogramState({
  date,
  clues,
  solution,
}: ColoredNonogramBoard): ColoredNonogramState {
  const { size } = clues;
  return {
    ...freshCore(date),
    size,
    clues,
    solution,
    entries: Array.from({ length: size ** 2 }, () => null),
    selected: null,
    brush: "fill",
    tone: 1,
    stroke: null,
    autoCrossed: NO_AUTO_CROSSES,
    hint: idleHint(0),
    history: NO_HISTORY,
    mistakes: NO_MISTAKES,
  };
}

const COLORED_RULES: BinaryGridRules<
  ColoredNonogramState,
  ColoredHintReason,
  number
> = {
  derive: pictureSettled,
  hint: (state) => nextColoredHint(state.clues, state.solution, state.entries),
};

export const coloredNonogramReducers = lineCrossModes((crossing) =>
  undoable(
    lineCrossing(playColored, formsColoredClue, crossing),
    pictureSnapshot,
  ),
);

function playColored(
  state: ColoredNonogramState,
  action: ColoredNonogramAction,
): ColoredNonogramState {
  switch (action.type) {
    case "set-brush":
      return state.brush === action.brush
        ? state
        : { ...state, brush: action.brush };

    case "set-tone":
      return state.brush === "fill" && state.tone === action.tone
        ? state
        : { ...state, brush: "fill", tone: action.tone };

    case "mark-cell":
    case "stroke-start":
    case "paint-over":
      return painting(
        state,
        action,
        (press) => toneFor(state, press),
        COLORED_RULES,
      );

    case "enter-value":
      return binaryGridReducer(
        state,
        { type: "enter-value", value: action.value === 1 ? state.tone : 0 },
        COLORED_RULES,
      );

    default:
      return binaryGridReducer(state, action, COLORED_RULES);
  }
}

function toneFor(state: ColoredNonogramState, press: Press): number {
  return pressedMark(brushMark(state.brush), press) === 1 ? state.tone : 0;
}
