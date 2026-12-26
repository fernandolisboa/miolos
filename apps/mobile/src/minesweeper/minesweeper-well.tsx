import type { MinesweeperState } from "@miolos/games/minesweeper";
import type { TapMode } from "@miolos/play/minesweeper/state";
import type { MinesweeperMoves } from "@miolos/play/minesweeper/use-minesweeper";
import { View } from "react-native";

import { drawnTracks, type Tracks } from "./layout";
import { Minefield, MinefieldSkeleton } from "./minefield";
import { MinefieldWell } from "./minefield-well";
import { TapModeToggle } from "./tap-mode";

export function MinesweeperPending({
  size,
  note,
}: {
  readonly size: Tracks;
  readonly note: string;
}) {
  return (
    <>
      <MinefieldWell tracks={size} note={note}>
        {(side) => <MinefieldSkeleton size={size} side={side} />}
      </MinefieldWell>
      <View aria-hidden style={{ pointerEvents: "none" }}>
        <TapModeToggle mode="open" onChange={() => undefined} />
      </View>
    </>
  );
}

export function MinesweeperWell({
  deal,
  game,
  turned = false,
  mode,
  onMode,
  moves,
  glowing,
}: {
  readonly deal?: string;
  readonly game: MinesweeperState;
  readonly turned?: boolean;
  readonly mode: TapMode;
  readonly onMode: (mode: TapMode) => void;
  readonly moves: Pick<MinesweeperMoves, "activate" | "mark">;
  readonly glowing: boolean;
}) {
  return (
    <>
      <MinefieldWell tracks={drawnTracks(game.size, turned)}>
        {(side) => (
          <Minefield
            key={deal}
            game={game}
            turned={turned}
            side={side}
            mode={mode}
            glowing={glowing}
            onActivate={moves.activate}
            onMark={moves.mark}
          />
        )}
      </MinefieldWell>
      <TapModeToggle mode={mode} onChange={onMode} />
    </>
  );
}
