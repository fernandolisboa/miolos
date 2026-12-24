import { radii, touchTargetMin } from "@miolos/ui/tokens";
import { Pressable, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { alpha, useTheme } from "../theme";
import { Raised } from "./raised";

const KINDS = {
  undo: {
    tilt: "-3deg",
    arrow: "M8.5 5 4 9.5 8.5 14M4.5 9.5h9.75a5.25 5.25 0 0 1 0 10.5H10",
  },
  redo: {
    tilt: "3deg",
    arrow: "M15.5 5 20 9.5 15.5 14M19.5 9.5H9.75a5.25 5.25 0 0 0 0 10.5H14",
  },
} as const;

export function PaperTag({
  kind,
  label,
  disabled = false,
  onPress,
}: {
  readonly kind: keyof typeof KINDS;
  readonly label: string;
  readonly disabled?: boolean;
  readonly onPress: () => void;
}) {
  const { palette } = useTheme();
  const { tilt, arrow } = KINDS[kind];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={{
        width: touchTargetMin,
        height: touchTargetMin,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {({ pressed }) => (
        <View style={{ transform: [{ rotate: tilt }] }}>
          <Raised
            offset={disabled ? 0 : 2}
            shadowColor={alpha(palette.ink, 0.22)}
            travel={2}
            pressed={pressed}
            style={{
              width: 34,
              height: 34,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: palette.line,
              borderRadius: radii.base,
              backgroundColor: disabled ? "transparent" : palette.paperCard,
            }}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24">
              <Path
                d={arrow}
                fill="none"
                stroke={disabled ? alpha(palette.ink2, 0.55) : palette.ink}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Raised>
        </View>
      )}
    </Pressable>
  );
}
