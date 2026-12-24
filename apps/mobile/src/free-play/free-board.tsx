import type { Choice } from "@miolos/play/free-play/choice";
import type { ComponentProps, ReactNode } from "react";

import { useBoardHaptics } from "../play/board-haptics";
import { EndingStage } from "../play/ending-stage";
import { PlayFrame, type PlayReadouts } from "../play/play-frame";
import { FreePlaySolvedCard } from "./solved-card";

export function FreeBoard({
  state,
  readouts,
  solvedChoices,
  picture,
  onNext,
  children,
  ...frame
}: Omit<ComponentProps<typeof PlayFrame>, "state" | "children"> & {
  readonly state: Parameters<typeof useBoardHaptics>[0];
  readonly readouts: PlayReadouts;
  readonly solvedChoices?: readonly Choice[];
  readonly picture?: ReactNode;
  readonly onNext: () => void;
  readonly children: (glowing: boolean) => ReactNode;
}) {
  useBoardHaptics(state);

  return (
    <EndingStage
      over={state.status === "solved"}
      won
      ending={() => (
        <FreePlaySolvedCard
          game={frame.game}
          choices={solvedChoices ?? frame.choices}
          picture={picture}
          onAgain={onNext}
        />
      )}
    >
      {(glowing) => (
        <PlayFrame {...frame} state={{ kind: "playing", readouts }}>
          {children(glowing)}
        </PlayFrame>
      )}
    </EndingStage>
  );
}
