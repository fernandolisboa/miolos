import { spacing } from "@miolos/ui/tokens";
import type { ComponentProps, ReactNode } from "react";
import { View } from "react-native";

import { BoardWell } from "../play/board-well";
import { GeneratingNote } from "../play/generating-note";
import { PlayFrame } from "../play/play-frame";
import { FreePlayErrorCard } from "./error-card";

export function PendingBoard({
  game,
  choices,
  picker,
  rules,
  failed,
  onRetry,
  rows,
  ...well
}: Omit<ComponentProps<typeof PlayFrame>, "state" | "children"> &
  Omit<ComponentProps<typeof BoardWell>, "overlay"> & {
    readonly failed: boolean;
    readonly onRetry: () => void;
    readonly rows?: ReactNode;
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
        <>
          <BoardWell game={game} overlay={<GeneratingNote />} {...well} />
          {rows === undefined ? null : (
            <View
              aria-hidden
              style={{ gap: spacing[2], marginTop: spacing[2] }}
            >
              {rows}
            </View>
          )}
        </>
      )}
    </PlayFrame>
  );
}
