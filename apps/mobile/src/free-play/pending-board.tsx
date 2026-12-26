import { messages } from "@miolos/play/i18n";
import type { ComponentProps } from "react";

import { PendingWell } from "../play/pending-well";
import { PlayFrame } from "../play/play-frame";
import { FreePlayErrorCard } from "./error-card";

export function PendingBoard({
  game,
  choices,
  picker,
  rules,
  failed,
  onRetry,
  ...well
}: Omit<ComponentProps<typeof PlayFrame>, "state" | "children"> &
  Omit<ComponentProps<typeof PendingWell>, "note"> & {
    readonly failed: boolean;
    readonly onRetry: () => void;
  }) {
  return (
    <PlayFrame
      game={game}
      choices={choices}
      picker={picker}
      rules={rules}
      state={{ kind: failed ? "error" : "generating" }}
    >
      {failed ? (
        <FreePlayErrorCard game={game} onRetry={onRetry} />
      ) : (
        <PendingWell
          game={game}
          note={messages.freePlay.generating}
          {...well}
        />
      )}
    </PlayFrame>
  );
}
