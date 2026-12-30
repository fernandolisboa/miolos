import type { MinesweeperState } from "@miolos/games/minesweeper";
import { minesweeperMessages } from "@miolos/play/minesweeper/messages";
import {
  sunkCells,
  tapMove,
  type TapMode,
} from "@miolos/play/minesweeper/state";
import {
  cellView,
  minesweeperCellLabel,
  type CellView,
} from "@miolos/play/minesweeper/view";
import { useSettings } from "@miolos/play/settings/settings";
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { View, type ViewProps } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";

import { useAnnouncement } from "../play/use-announcement";
import { useCellPress } from "../play/use-cell-press";
import { useWinWave } from "../play/win-wave";
import { useTheme } from "../theme";
import {
  drawnTracks,
  FRAME,
  finishedWidth,
  gridWidth,
  minefieldGrid,
  type Tracks,
} from "./layout";
import { MineCell, MineFace } from "./mine-cell";

const NONE: readonly number[] = [];

export const Minefield = memo(function Minefield({
  game,
  turned,
  side,
  mode,
  glowing,
  onActivate,
  onMark,
}: {
  readonly game: MinesweeperState;
  readonly turned: boolean;
  readonly side: number;
  readonly mode: TapMode;
  readonly glowing: boolean;
  readonly onActivate: (index: number) => void;
  readonly onMark: (index: number) => void;
}) {
  const { questionMarks } = useSettings().games.minesweeper;
  const grid = useMemo(
    () => minefieldGrid(game.size, turned, gridWidth(side)),
    [game.size, turned, side],
  );
  const [last, setLast] = useState<number | null>(null);
  const [read, setRead] = useState<{
    readonly index: number;
    readonly turn: number;
  } | null>(null);

  // Read at the tap, so a move changes neither the gesture nor any cell's props.
  const latest = useRef({ game, mode });
  useEffect(() => {
    latest.current = { game, mode };
  });

  const tap = useCallback(
    (index: number) => {
      const now = latest.current;
      setLast(index);
      if (tapMove(now.game, index, now.mode) === "mark") {
        onMark(index);
      } else {
        onActivate(index);
      }
    },
    [onActivate, onMark],
  );
  const reread = useCallback((index: number) => {
    setRead((before) => ({ index, turn: (before?.turn ?? 0) + 1 }));
  }, []);
  const activate = useCallback(
    (index: number) => {
      tap(index);
      reread(index);
    },
    [tap, reread],
  );
  const mark = useCallback(
    (index: number) => {
      onMark(index);
      reread(index);
    },
    [onMark, reread],
  );

  const { gesture, held } = useCellPress({
    cellAt: grid.cellAt,
    onTap: tap,
    onHold: onMark,
  });
  const sunk =
    held === null
      ? NONE
      : sunkCells(game, held, { chord: game.open[held] === true, mode });
  const delays = useWinWave({
    glowing,
    cells: useMemo(
      () => grid.cells.map(({ left, top }) => ({ x: left, y: top })),
      [grid],
    ),
    painted: null,
    selected: last,
  });

  const spoken = read === null ? undefined : grid.cells[read.index];
  useAnnouncement(
    read === null || spoken === undefined
      ? null
      : minesweeperCellLabel(
          spoken.row,
          spoken.column,
          cellView(game, read.index),
        ),
    read?.turn,
  );

  const fontSize = Math.min(grid.cell * 0.6, 24);
  return (
    <Frame>
      <GestureDetector gesture={gesture}>
        <View
          testID="minefield"
          collapsable={false}
          style={{ width: grid.width, height: grid.height }}
        >
          {grid.cells.map(({ left, top, row, column }, index) => (
            <MineCell
              key={index}
              index={index}
              left={left}
              top={top}
              size={grid.cell}
              fontSize={fontSize}
              row={row}
              column={column}
              view={cellView(game, index)}
              sunk={sunk.includes(index)}
              questionMarks={questionMarks}
              glowDelay={delays?.[index] ?? null}
              onActivate={activate}
              onMark={mark}
            />
          ))}
        </View>
      </GestureDetector>
    </Frame>
  );
});

export function FinishedMinefield({
  game,
  turned,
  room,
}: {
  readonly game: MinesweeperState;
  readonly turned: boolean;
  readonly room: number;
}) {
  const { columns } = drawnTracks(game.size, turned);
  const grid = minefieldGrid(game.size, turned, finishedWidth(columns, room));

  return (
    <Frame
      testID="finished-minefield"
      accessible
      accessibilityRole="image"
      accessibilityLabel={minesweeperMessages.finishedAria(
        game.status === "won",
      )}
    >
      <Faces grid={grid} viewOf={(index) => cellView(game, index)} />
    </Frame>
  );
}

export function MinefieldSkeleton({
  size,
  side,
}: {
  readonly size: Tracks;
  readonly side: number;
}) {
  return (
    <Frame>
      <Faces
        grid={minefieldGrid(size, false, gridWidth(side))}
        viewOf={() => "hidden"}
      />
    </Frame>
  );
}

function Faces({
  grid: { cell, cells, width, height },
  viewOf,
}: {
  readonly grid: ReturnType<typeof minefieldGrid>;
  readonly viewOf: (index: number) => CellView;
}) {
  return (
    <View testID="faces" style={{ width, height }}>
      {cells.map(({ left, top }, index) => (
        <MineFace
          key={index}
          left={left}
          top={top}
          size={cell}
          fontSize={cell * 0.7}
          view={viewOf(index)}
        />
      ))}
    </View>
  );
}

function Frame({
  children,
  ...access
}: ViewProps & { readonly children: ReactNode }) {
  const { palette } = useTheme();

  return (
    <View {...access} style={{ padding: FRAME, backgroundColor: palette.line }}>
      {children}
    </View>
  );
}
