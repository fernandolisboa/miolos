import { KEY_GLYPHS, type KeyGlyphName } from "@miolos/ui/key-glyphs";
import Svg, { Path } from "react-native-svg";

export function KeyGlyph({
  name,
  size,
  color,
}: {
  readonly name: KeyGlyphName;
  readonly size: number;
  readonly color: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={KEY_GLYPHS[name]}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
