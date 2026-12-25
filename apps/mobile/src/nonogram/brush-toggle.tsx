import type { PictureTone } from "@miolos/games/colored-nonogram";
import { coloredCopy, toneName } from "@miolos/play/colored-nonogram/copy";
import { messages } from "@miolos/play/i18n";
import type { NonogramBrush } from "@miolos/play/nonogram/state";
import { radii, shadows, spacing } from "@miolos/ui/tokens";
import { memo, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";

import { accentTint, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { toneFill } from "./tones";

const HEIGHT = 48;
const EDGE = 1.5;
export const BRUSH_HEIGHT = spacing[4] + HEIGHT + 2 * (spacing[1] + EDGE);

const { controls } = messages.games.nonogram.play;

export const ClassicBrushes = memo(function ClassicBrushes({
  brush,
  onSetBrush,
}: {
  readonly brush: NonogramBrush | null;
  readonly onSetBrush: (brush: NonogramBrush) => void;
}) {
  return (
    <Tray>
      <Segment
        label={controls.crossAria}
        width={64}
        active={brush === "cross"}
        onPress={() => {
          onSetBrush("cross");
        }}
      >
        {(ink) => <CrossIcon ink={ink} />}
      </Segment>
      <Segment
        label={controls.fillAria}
        width={64}
        active={brush === "fill"}
        onPress={() => {
          onSetBrush("fill");
        }}
      >
        {(ink) => (
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Rect x={5} y={5} width={14} height={14} fill={ink} />
          </Svg>
        )}
      </Segment>
    </Tray>
  );
});

export const ColoredBrushes = memo(function ColoredBrushes({
  tones,
  brush,
  tone,
  onSetBrush,
  onSetTone,
}: {
  readonly tones: readonly PictureTone[];
  readonly brush: NonogramBrush;
  readonly tone: number;
  readonly onSetBrush: (brush: NonogramBrush) => void;
  readonly onSetTone: (tone: number) => void;
}) {
  const { palette } = useTheme();

  return (
    <Tray>
      <Segment
        label={controls.crossAria}
        width={36}
        active={brush === "cross"}
        onPress={() => {
          onSetBrush("cross");
        }}
      >
        {(ink) => <CrossIcon ink={ink} />}
      </Segment>
      {tones.map((letter, at) => (
        <Segment
          key={letter}
          label={coloredCopy.swatchAria(toneName(tones, at + 1))}
          width={36}
          active={brush === "fill" && tone === at + 1}
          onPress={() => {
            onSetTone(at + 1);
          }}
        >
          {() => (
            <View
              testID={`swatch-${letter}`}
              style={{
                width: 20,
                height: 20,
                borderWidth: 1,
                borderColor: palette.ink,
                borderRadius: 2,
                backgroundColor: toneFill(palette, letter),
              }}
            />
          )}
        </Segment>
      ))}
    </Tray>
  );
});

function Tray({ children }: { readonly children: ReactNode }) {
  const { palette } = useTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignSelf: "center",
        gap: spacing[1],
        padding: spacing[1],
        borderWidth: EDGE,
        borderColor: palette.line,
        borderRadius: radii.base,
        backgroundColor: palette.paperTint,
      }}
    >
      {children}
    </View>
  );
}

function Segment({
  label,
  width,
  active,
  onPress,
  children,
}: {
  readonly label: string;
  readonly width: number;
  readonly active: boolean;
  readonly onPress: () => void;
  readonly children: (ink: string) => ReactNode;
}) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityState={{ checked: active }}
      accessibilityLabel={label}
      onPress={onPress}
    >
      {({ pressed }) => (
        <Raised
          offset={active ? shadows.sm : 0}
          shadowColor={accentTint(palette, "nonogram", 0.22)}
          travel={1}
          pressed={active && pressed}
          faceStyle={{
            width,
            height: HEIGHT,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: active ? palette.accentNonogram : undefined,
          }}
        >
          {children(active ? palette.paperCard : palette.accentNonogram)}
        </Raised>
      )}
    </Pressable>
  );
}

function CrossIcon({ ink }: { readonly ink: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path
        d="M6 6 18 18M18 6 6 18"
        fill="none"
        stroke={ink}
        strokeWidth={2.5}
        strokeLinecap="square"
      />
    </Svg>
  );
}
