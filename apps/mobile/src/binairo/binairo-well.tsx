import type { PlayState } from "@miolos/play/binairo/state";
import type { BinairoControls } from "@miolos/play/binairo/use-binairo-controls";
import { spacing } from "@miolos/ui/tokens";

import { BoardWell } from "../play/board-well";
import { BinairoBoard, BinairoSkeleton, cellBox } from "./binairo-board";
import { DIGITS_HEIGHT, DigitButtons } from "./digit-buttons";

const WELL = {
  game: "binairo",
  belowHeight: spacing[4] + DIGITS_HEIGHT,
  cellBox,
} as const;

export const binairoPending = {
  ...WELL,
  below: <DigitButtons />,
  children: (side: number) => <BinairoSkeleton side={side} />,
};

export function BinairoWell({
  state,
  controls,
  glowing,
}: {
  readonly state: PlayState;
  readonly controls: BinairoControls;
  readonly glowing: boolean;
}) {
  return (
    <BoardWell
      {...WELL}
      below={
        <DigitButtons paint={state.paint} onToggle={controls.toggleMode} />
      }
    >
      {(side) => (
        <BinairoBoard
          state={state}
          controls={controls}
          side={side}
          glowing={glowing}
        />
      )}
    </BoardWell>
  );
}
