import { Text, View } from "react-native";

import { useTheme } from "../theme";
import { BrandMark } from "./brand-mark";
import { type } from "./type";

export function Wordmark({
  label,
  detailed = false,
}: {
  readonly label: string;
  readonly detailed?: boolean;
}) {
  const { palette } = useTheme();
  const text = detailed ? type.hubWordmark : type.wordmark;
  const size = detailed ? 28 : 24;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: size * 0.22,
        transform: [{ rotate: "-1deg" }],
      }}
    >
      <BrandMark size={size} detailed={detailed} />
      <Text
        accessibilityRole={detailed ? "header" : "text"}
        style={[text, { color: palette.ink }]}
      >
        {label}
      </Text>
    </View>
  );
}
