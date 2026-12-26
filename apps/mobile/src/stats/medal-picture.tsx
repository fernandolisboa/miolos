import {
  MEDAL_STAR,
  medalGameSquare,
  medalStripes,
  type MedalArt,
  type MedalMark,
  type MedalTone,
} from "@miolos/play/medals/art";
import { accentKey } from "@miolos/ui/accents";
import type { Palette } from "@miolos/ui/tokens";
import Svg, { Circle, Line, Polygon, Rect, Text } from "react-native-svg";

import { mix, useTheme } from "../theme";
import { type } from "../ui/type";

function toneColor(palette: Palette, tone: MedalTone): string {
  switch (tone) {
    case "app":
      return palette.accentApp;
    case "paper":
      return palette.paperCard;
    case "ink":
      return palette.ink;
    default:
      return palette[accentKey[tone]];
  }
}

function Mark({ mark }: { readonly mark: MedalMark }) {
  const { palette } = useTheme();

  switch (mark.kind) {
    case "numeral": {
      const size = mark.text.length >= 3 ? 14 : 19;
      return (
        <Text
          x={32}
          // react-native-svg has no central baseline on Android.
          y={56 + size * 0.355}
          textAnchor="middle"
          fontFamily={type.tip.fontFamily}
          fontSize={size}
          fill={palette.ink}
        >
          {mark.text}
        </Text>
      );
    }
    case "games":
      return mark.colors.map((tone, index) => (
        <Rect
          key={tone}
          {...medalGameSquare(index)}
          width={7}
          height={7}
          rx={1.5}
          fill={toneColor(palette, tone)}
        />
      ));
    case "star":
      return (
        <Polygon
          points={MEDAL_STAR}
          fill="none"
          stroke={palette.ink}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      );
  }
}

function Stripes({
  tones,
  side,
}: {
  readonly tones: readonly MedalTone[];
  readonly side: -1 | 1;
}) {
  const { palette } = useTheme();

  return medalStripes(tones, side).map(({ tone, width, x1, x2 }, index) => (
    <Line
      key={index}
      testID="stripe"
      x1={x1}
      y1={0}
      x2={x2}
      y2={42}
      stroke={toneColor(palette, tone)}
      strokeWidth={width}
    />
  ));
}

export function MedalPicture({ art }: { readonly art: MedalArt }) {
  const { palette } = useTheme();
  const ribbon = toneColor(palette, art.ribbon);

  return (
    <Svg width={64} height={84} viewBox="0 0 64 84">
      <Polygon
        points="10,0 26,0 40,40 26,44"
        fill={mix(ribbon, "black", 0.8)}
      />
      <Stripes tones={art.stripes} side={1} />
      <Polygon testID="ribbon" points="54,0 38,0 24,40 38,44" fill={ribbon} />
      <Stripes tones={art.stripes} side={-1} />
      <Circle
        testID="disc-shadow"
        cx={35}
        cy={59}
        r={22}
        fill={ribbon}
        opacity={0.3}
      />
      <Circle
        cx={32}
        cy={56}
        r={22}
        fill={palette.paperCard}
        stroke={ribbon}
        strokeWidth={3}
      />
      <Circle
        cx={32}
        cy={56}
        r={16.5}
        fill="none"
        stroke={palette.line}
        strokeWidth={1}
      />
      <Mark mark={art.mark} />
    </Svg>
  );
}
