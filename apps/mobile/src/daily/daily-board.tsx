import type { ComponentProps, ReactNode } from "react";

import type { PlayGame, PlayReadouts } from "../play/play-frame";
import { DailyFrame } from "./daily-frame";
import { DailyScreen } from "./daily-screen";

export function DailyBoard({
  game,
  elapsed,
  readouts,
  children,
  ...screen
}: Omit<ComponentProps<typeof DailyScreen>, "game" | "result"> & {
  readonly game: PlayGame;
  readonly elapsed: number;
  readonly readouts: PlayReadouts;
  readonly children: (glowing: boolean) => ReactNode;
}) {
  return (
    <DailyScreen
      {...screen}
      game={game}
      result={{ elapsedMs: elapsed, hintsUsed: readouts.hint?.used ?? 0 }}
    >
      {(glowing) => (
        <DailyFrame
          game={game}
          clock={elapsed}
          state={{ kind: "playing", readouts }}
        >
          {children(glowing)}
        </DailyFrame>
      )}
    </DailyScreen>
  );
}
