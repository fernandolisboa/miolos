import { bestTimeLine } from "@miolos/play/free-play/best-time-line";
import { minesweeperLevelChoice } from "@miolos/play/free-play/minesweeper-choice";
import {
  useFreeMinesweeper,
  type MinesweeperDeps,
} from "@miolos/play/free-play/use-free-minesweeper";
import { messages } from "@miolos/play/i18n";
import { minesweeperMessages } from "@miolos/play/minesweeper/messages";
import type { TapMode } from "@miolos/play/minesweeper/state";
import { spacing } from "@miolos/ui/tokens";
import { useMemo, useState } from "react";
import { Text, useWindowDimensions, View } from "react-native";

import { copy } from "../copy";
import { drawnTracks } from "../minesweeper/layout";
import { FinishedMinefield, Minefield } from "../minesweeper/minefield";
import { MinefieldWell } from "../minesweeper/minefield-well";
import { TapModeToggle } from "../minesweeper/tap-mode";
import { useMinefieldHaptics } from "../minesweeper/use-minefield-haptics";
import { EndingStage } from "../play/ending-stage";
import { PlayFrame } from "../play/play-frame";
import { TimerReadout } from "../play/timer-readout";
import { useTheme } from "../theme";
import { type } from "../ui/type";
import { MinesweeperSizeForm } from "./minesweeper-size-form";
import { FreePlaySolvedCard } from "./solved-card";
import { resultCardRoom } from "../play/result-card";

export function MinesweeperFreeScreen({
  deps,
}: {
  readonly deps?: MinesweeperDeps;
}) {
  const mines = useFreeMinesweeper(deps);
  const { chooseLevel, newGame } = mines;
  const { game, level, seed } = mines.play;
  const { rows, columns } = game.size;
  const [mode, setMode] = useState<TapMode>("open");
  const { width } = useWindowDimensions();
  const choices = useMemo(
    () => [minesweeperLevelChoice(level, chooseLevel)],
    [level, chooseLevel],
  );
  // 30 columns of 24 dp never fit a phone held upright; a custom board never turns.
  const turned = level === "expert";
  const won = game.status === "won";
  const lost = game.status === "lost";
  useMinefieldHaptics(game);

  return (
    <EndingStage
      over={won || lost}
      won={won}
      ending={() => (
        <FreePlaySolvedCard
          game="minesweeper"
          choices={choices}
          lost={lost}
          onAgain={newGame}
          picture={
            <View style={{ alignItems: "center", gap: spacing[3] }}>
              <FinishedMinefield
                game={game}
                turned={turned}
                room={resultCardRoom(width)}
              />
              <TimerReadout elapsedMs={mines.elapsedMs} />
              <BestTime line={bestTimeLine(mines.bestTime)} />
            </View>
          }
        />
      )}
    >
      {(glowing) => (
        <PlayFrame
          game="minesweeper"
          choices={choices}
          rules={copy.minesweeper.rules}
          clock={mines.elapsedMs}
          state={{
            kind: "playing",
            readouts: {
              progress: minesweeperMessages.progressShort(mines.minesLeft),
              mistakesLeft: null,
              hint: null,
              onReset: game.status === "ready" ? null : newGame,
              resetCopy: messages.games.minesweeper.play.reset,
            },
          }}
        >
          {level === "custom" ? (
            <MinesweeperSizeForm size={game.size} onPlay={mines.playCustom} />
          ) : null}
          <MinefieldWell tracks={drawnTracks(game.size, turned)}>
            {(side) => (
              <Minefield
                key={`${rows}×${columns}×${game.size.mines}:${seed}`}
                game={game}
                turned={turned}
                side={side}
                mode={mode}
                glowing={glowing}
                onActivate={mines.activate}
                onMark={mines.mark}
              />
            )}
          </MinefieldWell>
          <TapModeToggle mode={mode} onChange={setMode} />
        </PlayFrame>
      )}
    </EndingStage>
  );
}

function BestTime({
  line,
}: {
  readonly line: ReturnType<typeof bestTimeLine>;
}) {
  const { palette } = useTheme();

  if (line === null) {
    return null;
  }
  if (line.isNew) {
    return (
      <View
        style={{
          borderBottomWidth: 2,
          borderBottomColor: palette.accentMinesweeper,
        }}
      >
        <Text style={[type.bestTime, { color: palette.ink }]}>{line.text}</Text>
      </View>
    );
  }
  return (
    <Text
      style={[
        type.body,
        { fontVariant: ["tabular-nums"], color: palette.ink2 },
      ]}
    >
      {line.text}
    </Text>
  );
}
