import type { Game } from "@miolos/core";
import type { ReactNode } from "react";

import { accentTint, useTheme } from "../theme";
import { Raised } from "../ui/raised";

export function BoardPaper({
  game,
  padding,
  children,
}: {
  readonly game: Game;
  readonly padding: number;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();

  return (
    <Raised
      offset={5}
      shadowColor={accentTint(palette, game, 0.2)}
      faceStyle={{
        padding,
        backgroundColor: palette.paperCard,
        borderWidth: 1,
        borderColor: palette.line,
      }}
    >
      {children}
    </Raised>
  );
}
