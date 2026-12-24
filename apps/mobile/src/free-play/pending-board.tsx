import type { ComponentProps } from "react";

import { BoardWell } from "../play/board-well";
import { GeneratingNote } from "../play/generating-note";
import { PlayFrame } from "../play/play-frame";
import { FreePlayErrorCard } from "./error-card";

export function PendingBoard({
  game,
  choices,
  picker,
  onRules,
  failed,
  onRetry,
  ...well
}: Omit<ComponentProps<typeof PlayFrame>, "state" | "children"> &
  Omit<ComponentProps<typeof BoardWell>, "overlay"> & {
    readonly failed: boolean;
    readonly onRetry: () => void;
  }) {
  return (
    <PlayFrame
      game={game}
      choices={choices}
      picker={picker}
      onRules={onRules}
      state={{ kind: failed ? "error" : "generating" }}
    >
      {failed ? (
        <FreePlayErrorCard game={game} onRetry={onRetry} />
      ) : (
        <BoardWell game={game} overlay={<GeneratingNote />} {...well} />
      )}
    </PlayFrame>
  );
}
