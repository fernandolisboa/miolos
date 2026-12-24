import { accentKey } from "@miolos/ui/accents";
import { BRAIN, BRAIN_LOBES, brandMarkCut } from "@miolos/ui/brand-mark";
import { View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";

import { useTheme } from "../theme";

// `size` is the web's 1em: the mark is 1.12em wide and 1em tall.
export function BrandMark({
  size,
  detailed = false,
}: {
  readonly size: number;
  readonly detailed?: boolean;
}) {
  const { palette } = useTheme();
  const cut = brandMarkCut(detailed);

  return (
    <View aria-hidden>
      <Svg width={size * 1.12} height={size} viewBox={cut.viewBox}>
        <Path d={BRAIN} fill={palette.paperCard} />
        {cut.cells.map(({ x, y, lobe }) => (
          <Rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={cut.side}
            height={cut.side}
            rx={cut.radius}
            fill={palette[accentKey[BRAIN_LOBES[lobe]!]]}
          />
        ))}
        <Path
          d={BRAIN}
          fill="none"
          stroke={palette.ink}
          strokeWidth={cut.outline}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
