import {
  TONE_GRID,
  TONE_GRID_SIDE,
} from "@miolos/play/free-play/tone-grid-icon";
import Svg, { Rect } from "react-native-svg";

import { useTheme } from "../theme";
import { toneFill } from "./tones";

export function ColoredGridIcon({ on }: { readonly on: boolean }) {
  const { palette } = useTheme();

  return (
    <Svg
      width={TONE_GRID_SIDE}
      height={TONE_GRID_SIDE}
      viewBox={`0 0 ${TONE_GRID_SIDE} ${TONE_GRID_SIDE}`}
    >
      {TONE_GRID.map(({ tone, ...square }, at) => (
        <Rect
          key={at}
          testID="grid-icon-tone"
          {...square}
          fill={on ? toneFill(palette, tone) : palette.accentNonogram}
          stroke={palette.ink}
          strokeWidth={0.75}
        />
      ))}
    </Svg>
  );
}
