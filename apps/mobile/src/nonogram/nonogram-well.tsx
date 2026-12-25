import type { NonogramSize } from "@miolos/core";
import { COLORED_PICTURE_RULES } from "@miolos/play/colored-nonogram/marks";
import type { ColoredNonogramState } from "@miolos/play/colored-nonogram/state";
import type { ColoredNonogramControls } from "@miolos/play/colored-nonogram/use-colored-nonogram-controls";
import type { NonogramVariant } from "@miolos/play/free-play/catalog";
import { NONOGRAM_PICTURE_RULES } from "@miolos/play/nonogram/marks";
import type { NonogramPlayState } from "@miolos/play/nonogram/state";
import type { NonogramControls } from "@miolos/play/nonogram/use-nonogram-controls";
import { usePictureMarks } from "@miolos/play/nonogram/use-picture-marks";
import { useMemo, type ComponentProps, type ReactNode } from "react";
import { useWindowDimensions, View } from "react-native";

import { BoardWell } from "../play/board-well";
import { BRUSH_HEIGHT, ClassicBrushes, ColoredBrushes } from "./brush-toggle";
import { cellBox, pictureFit } from "./geometry";
import { PictureBoard, PictureSkeleton } from "./picture-board";
import { classicRails, coloredRails, emptyRails, type Rails } from "./rails";

export function useNonogramPending(
  size: NonogramSize,
  variant: NonogramVariant,
) {
  const well = usePictureWell(emptyRails(size), size, variant);
  return {
    ...well,
    below: (
      <View style={{ pointerEvents: "none" }}>
        <ClassicBrushes brush={null} onSetBrush={() => undefined} />
      </View>
    ),
    children: (side: number) => <PictureSkeleton size={size} side={side} />,
  };
}

function usePictureWell(
  rails: Rails,
  size: NonogramSize,
  variant: NonogramVariant,
) {
  const { width } = useWindowDimensions();
  return {
    game: "nonogram" as const,
    ...pictureFit(rails, size, variant, width),
    belowHeight: BRUSH_HEIGHT,
    cellBox: cellBox(rails),
  };
}

export function ClassicWell({
  state,
  controls,
  glowing,
}: {
  readonly state: NonogramPlayState;
  readonly controls: NonogramControls;
  readonly glowing: boolean;
}) {
  const { clues, solution, entries, mistakes, brush } = state;
  const marks = usePictureMarks(
    clues,
    solution,
    entries,
    mistakes,
    NONOGRAM_PICTURE_RULES,
  );
  const rails = useMemo(() => classicRails(clues), [clues]);

  return (
    <PictureWell
      variant="classico"
      size={state.size}
      below={<ClassicBrushes brush={brush} onSetBrush={controls.setBrush} />}
      state={state}
      controls={controls}
      marks={marks}
      rails={rails}
      tones={null}
      fillMark={1}
      glowing={glowing}
    />
  );
}

export function ColoredWell({
  size,
  state,
  controls,
  glowing,
}: {
  readonly size: NonogramSize;
  readonly state: ColoredNonogramState;
  readonly controls: ColoredNonogramControls;
  readonly glowing: boolean;
}) {
  const { clues, solution, entries, mistakes, brush, tone } = state;
  const marks = usePictureMarks(
    clues,
    solution,
    entries,
    mistakes,
    COLORED_PICTURE_RULES,
  );
  const rails = useMemo(() => coloredRails(clues), [clues]);

  return (
    <PictureWell
      variant="cores"
      size={size}
      below={
        <ColoredBrushes
          tones={clues.palette}
          brush={brush}
          tone={tone}
          onSetBrush={controls.setBrush}
          onSetTone={controls.setTone}
        />
      }
      state={state}
      controls={controls}
      marks={marks}
      rails={rails}
      tones={clues.palette}
      fillMark={tone}
      glowing={glowing}
    />
  );
}

function PictureWell({
  variant,
  size,
  below,
  ...board
}: Omit<ComponentProps<typeof PictureBoard>, "side"> & {
  readonly variant: NonogramVariant;
  readonly size: NonogramSize;
  readonly below: ReactNode;
}) {
  const well = usePictureWell(board.rails, size, variant);

  return (
    <BoardWell {...well} below={below}>
      {(side) => <PictureBoard {...board} side={side} />}
    </BoardWell>
  );
}
