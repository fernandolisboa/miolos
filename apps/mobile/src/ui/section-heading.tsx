import { useTheme } from "../theme";
import { type } from "./type";
import { Text } from "./text";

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
