import type { PictureTone } from "@miolos/games/colored-nonogram";
import { coloredCellLabel } from "@miolos/play/colored-nonogram/cell-view";
import { nonogramCellLabel } from "@miolos/play/nonogram/cell-view";
import type { NonogramCellValue } from "@miolos/play/nonogram/state";
import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { copy } from "../copy";
import { cellAccess } from "../play/cell-access";
import { CellTint, Cross, Ring } from "../play/cell-parts";
import { glow } from "../play/glow";
import { WrongMark } from "../play/wrong-mark";
import { accentTint, useTheme } from "../theme";
import { cellInsets } from "./geometry";
import { toneFill, toneInk } from "./tones";

const WRITES: Readonly<Record<string, NonogramCellValue>> = {
  fill: 1,
  cross: 0,
  erase: null,
};
const actions = (fill: string) => [
  { name: "fill", label: fill },
  { name: "cross", label: copy.mark },
  { name: "erase", label: copy.erase },
];
const PLAIN_ACTIONS = actions(copy.nonogram.fill);
const COLORED_ACTIONS = actions(copy.nonogram.paint);

export const toneOf = (
  tones: readonly PictureTone[] | null,
  value: number | null,
): PictureTone | null => (value ? (tones?.[value - 1] ?? null) : null);

export const PictureCell = memo(function PictureCell({
  index,
  size,
  left,
  top,
  width,
  height,
  tones,
  value,
  wrong,
  hinted,
  spotlit,
  clues,
  glowDelay,
  onActivate,
  onWrite,
}: {
  readonly index: number;
  readonly size: number;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly tones: readonly PictureTone[] | null;
  readonly value: number | null;
  readonly wrong: boolean;
  readonly hinted: boolean;
  readonly spotlit: boolean;
  readonly clues: string;
  readonly glowDelay: number | null;
  readonly onActivate: (index: number) => void;
  readonly onWrite: (index: number, value: NonogramCellValue) => void;
}) {
  const { palette } = useTheme();
  const insets = cellInsets(index, size);
  const inner = Math.min(
    width - insets.left - insets.right,
    height - insets.top - insets.bottom,
  );
  const tone = toneOf(tones, value);
  const ink = tone === null ? null : toneInk(palette, tone);
  const filled = value !== null && value !== 0;
  const ringed = hinted && value !== null;

  return (
    <Animated.View
      testID={`cell-${index}`}
      {...cellAccess({
        label:
          tones === null
            ? nonogramCellLabel(index, size, {
                value: value as NonogramCellValue,
                wrong,
              })
            : coloredCellLabel(index, size, { palette: tones, value, wrong }),
        actions: tones === null ? PLAIN_ACTIONS : COLORED_ACTIONS,
        onActivate: () => {
          onActivate(index);
        },
        onAction: (name) => {
          onWrite(index, WRITES[name] ?? null);
        },
      })}
      accessibilityHint={clues}
      style={[
        {
          position: "absolute",
          left,
          top,
          width,
          height,
          backgroundColor:
            tone !== null
              ? toneFill(palette, tone)
              : filled
                ? palette.accentNonogram
                : palette.paperDesk,
        },
        glowDelay === null ? null : glow(palette, "nonogram", glowDelay).face,
      ]}
    >
      {spotlit ? (
        <CellTint radius={0} color={accentTint(palette, "nonogram", 0.08)} />
      ) : null}
      {value === 0 || ringed || wrong ? (
        <View
          testID="inner"
          style={[
            StyleSheet.absoluteFill,
            insets,
            { alignItems: "center", justifyContent: "center" },
          ]}
        >
          {value === 0 ? (
            <Cross width={inner * 0.6} weight={1.5} ink={palette.ink2} />
          ) : null}
          {ringed ? (
            <Ring
              width={2}
              color={
                ink ?? (filled ? palette.paperDesk : palette.accentNonogram)
              }
            />
          ) : null}
          {wrong ? <WrongMark cell={inner} edge={ink ?? undefined} /> : null}
        </View>
      ) : null}
    </Animated.View>
  );
});
