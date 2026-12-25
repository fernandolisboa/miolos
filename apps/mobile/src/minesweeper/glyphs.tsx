import { MINE_GLYPHS } from "@miolos/ui/mine-glyphs";
import Svg, { Circle, Path } from "react-native-svg";

import { useTheme } from "../theme";

export function Flag({ pole }: { readonly pole: string }) {
  const { accentApp } = useTheme().palette;

  return (
    <>
      <Path d={MINE_GLYPHS.pole} fill="none" stroke={pole} strokeWidth={2} />
      <Path d={MINE_GLYPHS.cloth} fill={accentApp} />
    </>
  );
}

export function FlagGlyph({
  size,
  pole,
  crossed = false,
}: {
  readonly size: number;
  readonly pole: string;
  readonly crossed?: boolean;
}) {
  const { accentApp } = useTheme().palette;

  return (
    <Svg testID="flag" width={size} height={size} viewBox="0 0 24 24">
      <Flag pole={pole} />
      {crossed ? (
        <Path
          testID="flag-cross"
          d={MINE_GLYPHS.cross}
          fill="none"
          stroke={accentApp}
          strokeWidth={2.5}
        />
      ) : null}
    </Svg>
  );
}

export function MineGlyph({ size }: { readonly size: number }) {
  const { ink } = useTheme().palette;

  return (
    <Svg testID="mine" width={size} height={size} viewBox="0 0 24 24">
      <Path d={MINE_GLYPHS.spikes} fill="none" stroke={ink} strokeWidth={2} />
      <Circle cx={12} cy={12} r={6} fill={ink} />
    </Svg>
  );
}
