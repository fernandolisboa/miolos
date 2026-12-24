import { View } from "react-native";

import { useTheme } from "../theme";

export function WrongMark({
  cell,
  edge = "transparent",
}: {
  readonly cell: number;
  readonly edge?: string;
}) {
  const { palette } = useTheme();
  const size = Math.min(18, cell * 0.45);

  return (
    <View
      testID="wrong-mark"
      aria-hidden
      style={{
        position: "absolute",
        top: 3,
        right: 3,
        width: size,
        height: size,
        pointerEvents: "none",
        backgroundImage: `linear-gradient(to bottom left, ${palette.accentApp} 46%, ${palette.paperCard} 46%, ${palette.paperCard} 66%, ${edge} 66%, ${edge} 72%, transparent 72%)`,
      }}
    />
  );
}
