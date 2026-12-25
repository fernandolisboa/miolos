import { accentKey } from "@miolos/ui/accents";
import { View } from "react-native";

import { useTheme } from "../theme";

const SHEETS = [
  { left: 0, top: 4, tilt: "-8deg", accent: "termo" },
  { left: 6.7, top: 0.7, tilt: "5deg", accent: "queens" },
  { left: 12.6, top: 6.8, tilt: "-3deg", accent: "sudoku" },
] as const;

export function FreePlayMark() {
  const { palette } = useTheme();

  return (
    <View testID="free-play-mark" style={{ aspectRatio: 6 / 5 }}>
      {SHEETS.map(({ left, top, tilt, accent }) => (
        <View
          key={accent}
          style={{
            position: "absolute",
            left,
            top,
            width: "55%",
            aspectRatio: 1,
            borderRadius: 3,
            backgroundColor: palette[accentKey[accent]],
            transform: [{ rotate: tilt }],
          }}
        />
      ))}
    </View>
  );
}
