import type { PictureTone } from "@miolos/games/colored-nonogram";
import { coloredCopy, toneName } from "@miolos/play/colored-nonogram/copy";
import { messages } from "@miolos/play/i18n";
import type { NonogramBrush } from "@miolos/play/nonogram/state";
import { spacing } from "@miolos/ui/tokens";
import { memo, type ComponentProps } from "react";
import { View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";

import { Segment, Tray, TRAY_EDGE } from "../play/segments";
import { useTheme } from "../theme";
import { toneFill } from "./tones";

const HEIGHT = 48;
export const BRUSH_HEIGHT = spacing[4] + HEIGHT + 2 * TRAY_EDGE;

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
      <Brush
        label={controls.crossAria}
        width={64}
        active={brush === "cross"}
        onPress={() => {
          onSetBrush("cross");
        }}
      >
        {(ink) => <CrossIcon ink={ink} />}
      </Brush>
      <Brush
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
      </Brush>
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
      <Brush
        label={controls.crossAria}
        width={36}
        active={brush === "cross"}
        onPress={() => {
          onSetBrush("cross");
        }}
      >
        {(ink) => <CrossIcon ink={ink} />}
      </Brush>
      {tones.map((letter, at) => (
        <Brush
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
        </Brush>
      ))}
    </Tray>
  );
});

function Brush(
  segment: Omit<ComponentProps<typeof Segment>, "accent" | "height">,
) {
  return <Segment accent="nonogram" height={HEIGHT} {...segment} />;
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
