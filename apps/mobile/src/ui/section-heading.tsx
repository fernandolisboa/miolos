import { Text } from "react-native";

import { useTheme } from "../theme";
import { type } from "./type";

export function SectionHeading({ children }: { readonly children: string }) {
  const { palette } = useTheme();

  return (
    <Text
      accessibilityRole="header"
      style={[type.cardTitle, { color: palette.ink }]}
    >
      {children}
    </Text>
  );
}
