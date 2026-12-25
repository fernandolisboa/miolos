import { Text } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";

export function WaitingNote({ children }: { readonly children: string }) {
  const { palette } = useTheme();

  return (
    <Text style={[type.note, { color: palette.ink2, textAlign: "center" }]}>
      {children}
    </Text>
  );
}
