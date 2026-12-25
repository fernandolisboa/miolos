import type { PictureTone } from "@miolos/games/colored-nonogram";
import type { NonogramControls } from "@miolos/play/nonogram/use-nonogram-controls";
import type { usePictureMarks } from "@miolos/play/nonogram/use-picture-marks";
import type { BinaryGridState } from "@miolos/play/play/binary-grid";
import { useSettings } from "@miolos/play/settings/settings";
import { memo, useMemo, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import Svg, { Path, Rect } from "react-native-svg";

import { gridPoints } from "../play/square-grid";
import { useStrokeCells } from "../play/use-stroke-cells";
import { useWinWave } from "../play/win-wave";
import { useTheme } from "../theme";
import { ClueRail, railLabel } from "./clue-rail";
import { pictureGrid, RULES, startsGroup, type PictureGrid } from "./geometry";
import { PictureCell, toneOf } from "./picture-cell";
import { emptyRails, type Rails } from "./rails";
import { toneInk } from "./tones";

export type PictureMarks = ReturnType<typeof usePictureMarks>;

export function PictureBoard({
  state,
  controls,
  marks: { wrong, placed },
  rails,
  tones,
  fillMark,
  side,
  glowing,
}: {
  readonly state: BinaryGridState<unknown, number>;
  readonly controls: NonogramControls;
  readonly marks: PictureMarks;
  readonly rails: Rails;
  readonly tones: readonly PictureTone[] | null;
  readonly fillMark: number;
  readonly side: number;
  readonly glowing: boolean;
}) {
  const { palette } = useTheme();
  const { size, entries, selected, hint } = state;
  const { straightDrag } = useSettings().games.nonogram;
  const grid = useMemo(() => pictureGrid(rails, side), [rails, side]);
  const points = useMemo(() => gridPoints(size), [size]);
  const clues = useMemo(
    () =>
      points.map(
        ({ x, y }) =>
          `${railLabel("row", y, rails.rows[y]!)}. ${railLabel("column", x, rails.cols[x]!)}`,
      ),
    [points, rails],
  );
  const { gesture, painted, activate, write } = useStrokeCells({
    entries,
    controls: { ...controls, tapCell: controls.markCell },
    painting: true,
    straight: straightDrag ? size : undefined,
    fillMark,
    cellAt: grid.cellAt,
  });
  const delays = useWinWave({ glowing, cells: points, painted, selected });
  const caret = selected === null ? null : grid.boxOf(selected);
  const caretTone = toneOf(
    tones,
    selected === null ? null : (entries[selected] ?? null),
  );

  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false}>
        <Field
          grid={grid}
          rails={rails}
          placed={placed}
          // The card is tilted: without this its paper shows between two fills.
          backing={palette.ink}
        >
          {points.map((_point, index) => {
            const { left, top, right, bottom } = grid.boxOf(index);
            return (
              <PictureCell
                key={index}
                index={index}
                size={size}
                left={left}
                top={top}
                width={right - left}
                height={bottom - top}
                tones={tones}
                value={entries[index] ?? null}
                wrong={wrong.has(index)}
                hinted={hint.lastIndex === index}
                spotlit={hint.spotlight.includes(index)}
                clues={clues[index]!}
                glowDelay={delays?.[index] ?? null}
                onActivate={activate}
                onWrite={write}
              />
            );
          })}
          <Rules grid={grid} />
          {caret === null ? null : (
            <View
              testID={`caret-${selected}`}
              style={{
                position: "absolute",
                left: caret.left,
                top: caret.top,
                width: caret.right - caret.left,
                height: caret.bottom - caret.top,
                borderWidth: 2,
                borderColor:
                  caretTone === null
                    ? palette.ink
                    : toneInk(palette, caretTone),
                pointerEvents: "none",
              }}
            />
          )}
        </Field>
      </View>
    </GestureDetector>
  );
}

export function PictureSkeleton({
  size,
  side,
}: {
  readonly size: number;
  readonly side: number;
}) {
  const { palette } = useTheme();
  const rails = useMemo(() => emptyRails(size), [size]);
  const grid = useMemo(() => pictureGrid(rails, side), [rails, side]);

  return (
    <Field grid={grid} rails={rails} placed={null} backing={palette.paperTint}>
      <Rules grid={grid} />
    </Field>
  );
}

function Field({
  grid: { columns, rows },
  rails,
  placed,
  backing,
  children,
}: {
  readonly grid: PictureGrid;
  readonly rails: Rails;
  readonly placed: PictureMarks["placed"];
  readonly backing: string;
  readonly children: ReactNode;
}) {
  const left = columns[0]!;
  const top = rows[0]!;
  const right = columns.at(-1)!;
  const bottom = rows.at(-1)!;

  return (
    <View testID="nonogram-grid" style={{ width: right, height: bottom }}>
      {rails.cols.map((rail, index) => (
        <ClueRail
          key={index}
          kind="column"
          index={index}
          rail={rail}
          placed={placed?.cols[index]}
          left={columns[index]!}
          top={0}
          width={columns[index + 1]! - columns[index]!}
          height={top}
        />
      ))}
      {rails.rows.map((rail, index) => (
        <ClueRail
          key={index}
          kind="row"
          index={index}
          rail={rail}
          placed={placed?.rows[index]}
          left={0}
          top={rows[index]!}
          width={left}
          height={rows[index + 1]! - rows[index]!}
        />
      ))}
      <View
        testID="nonogram-field"
        style={{
          position: "absolute",
          left,
          top,
          width: right - left,
          height: bottom - top,
          backgroundColor: backing,
        }}
      />
      {children}
    </View>
  );
}

const Rules = memo(function Rules({
  grid: { columns, rows },
}: {
  readonly grid: PictureGrid;
}) {
  const { palette } = useTheme();
  const left = columns[0]!;
  const top = rows[0]!;
  const width = columns.at(-1)! - left;
  const height = rows.at(-1)! - top;
  const lines = (weight: number, wanted: (track: number) => boolean) =>
    columns
      .slice(1, -1)
      .map((_edge, at) => at + 1)
      .filter(wanted)
      .map(
        (track) =>
          `M${columns[track]! - left + weight / 2} 0v${height}M0 ${rows[track]! - top + weight / 2}h${width}`,
      )
      .join("");

  return (
    <View
      testID="rules"
      aria-hidden
      style={[
        StyleSheet.absoluteFill,
        { left, top, width, height, pointerEvents: "none" },
      ]}
    >
      <Svg testID="rules-svg" width={width} height={height}>
        <Path
          testID="hairlines"
          d={lines(RULES.hairline, (track) => !startsGroup(track))}
          stroke={palette.ink}
          strokeOpacity={0.5}
          strokeWidth={RULES.hairline}
        />
        <Path
          testID="group-lines"
          d={lines(RULES.group, startsGroup)}
          stroke={palette.ink}
          strokeWidth={RULES.group}
        />
        <Rect
          testID="frame-line"
          x={RULES.frame / 2}
          y={RULES.frame / 2}
          width={width - RULES.frame}
          height={height - RULES.frame}
          fill="none"
          stroke={palette.ink}
          strokeWidth={RULES.frame}
        />
      </Svg>
    </View>
  );
});
