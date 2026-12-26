import type { PictureTone } from "@miolos/games/colored-nonogram";
import type { SolvedPicture } from "@miolos/play/free-play/use-free-picture-board";
import {
  pictureOutline,
  picturePath,
  tonesFit,
} from "@miolos/play/play/picture-path";
import { useSettings } from "@miolos/play/settings/settings";
import { durations } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "../theme";
import { toneFill } from "./tones";

const OUTLINE = 1.5;
// Wide enough, turned 45 degrees, to start and end clear of both corners.
const sweepOf = (side: number) => (side * 2.4) / Math.SQRT2;
// Two unit squares side by side show a seam without a hair of overlap.
const OVERLAP = 0.08;

const wipe = (sweep: number) => ({
  animationName: { from: { width: 0 }, to: { width: sweep } },
  animationDuration: durations.slow * 3.6,
  animationDelay: durations.slow,
  animationTimingFunction: "ease-in-out" as const,
  animationFillMode: "both" as const,
});

export function PictureArt({
  picture: { size, cells, tones },
  label,
  side,
  fresh,
}: {
  readonly picture: SolvedPicture;
  readonly label: string;
  readonly side: number;
  readonly fresh: boolean;
}) {
  const { palette } = useTheme();
  const { endAnimation } = useSettings();
  const lively = !useReducedMotion() && endAnimation && fresh;
  const painted =
    tones !== undefined && tonesFit(tones, cells) ? tones : undefined;

  const drawing = (children: ReactNode) => (
    <Svg width={side} height={side} viewBox={`0 0 ${size} ${size}`}>
      {children}
    </Svg>
  );
  const fill = (d: string, color: string, name: string) => (
    <Path
      key={name}
      testID={name}
      d={d}
      fill={color}
      stroke={color}
      strokeWidth={OVERLAP}
    />
  );

  return (
    <View
      testID="picture"
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={{ width: side, height: side }}
    >
      {drawing(
        fill(picturePath(size, cells, 1), palette.accentNonogram, "silhouette"),
      )}
      {painted === undefined ? null : (
        <DiagonalWipe on={lively} side={side}>
          {drawing(
            <>
              {[...new Set(painted.replaceAll(".", ""))].map((tone) =>
                fill(
                  picturePath(size, painted, tone),
                  toneFill(palette, tone as PictureTone),
                  `tone-${tone}`,
                ),
              )}
              <Path
                testID="outline"
                d={pictureOutline(size, cells)}
                fill="none"
                stroke={palette.ink}
                strokeWidth={(OUTLINE * size) / side}
                strokeLinecap="square"
              />
            </>,
          )}
        </DiagonalWipe>
      )}
    </View>
  );
}

// React Native clips only to upright boxes, so a turned box grows over a
// picture turned back.
function DiagonalWipe({
  on,
  side,
  children,
}: {
  readonly on: boolean;
  readonly side: number;
  readonly children: ReactNode;
}) {
  if (!on) {
    return <View style={StyleSheet.absoluteFill}>{children}</View>;
  }
  const sweep = sweepOf(side);
  const offset = (side - sweep) / 2;
  const square = { width: sweep, height: sweep };
  return (
    <View
      style={{
        position: "absolute",
        left: offset,
        top: offset,
        ...square,
        transform: [{ rotate: "45deg" }],
      }}
    >
      <Animated.View
        testID="wipe"
        style={[{ height: sweep, overflow: "hidden" }, wipe(sweep)]}
      >
        <View
          style={{
            ...square,
            alignItems: "center",
            justifyContent: "center",
            transform: [{ rotate: "-45deg" }],
          }}
        >
          {children}
        </View>
      </Animated.View>
    </View>
  );
}
