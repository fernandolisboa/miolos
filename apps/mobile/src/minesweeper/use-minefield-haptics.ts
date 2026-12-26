import type { MinesweeperState } from "@miolos/games/minesweeper";
import { useEffect, useRef } from "react";

import { feel } from "../play/haptics";

export function useMinefieldHaptics(game: MinesweeperState): void {
  const felt = useRef(game);

  useEffect(() => {
    const before = felt.current;
    felt.current = game;
    // Only a deal brings new cells that nobody has opened.
    const dealt = game.status === "ready" && game.open !== before.open;
    if (game === before || dealt) {
      return;
    }
    feel(
      game.status === "won" ? "won" : game.status === "lost" ? "wrong" : "tick",
    );
  }, [game]);
}

export function MinefieldHaptics({
  game,
}: {
  readonly game: MinesweeperState;
}): null {
  useMinefieldHaptics(game);
  return null;
}
