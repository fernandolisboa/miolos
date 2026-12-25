import { radii, spacing } from "@miolos/ui/tokens";
import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";

export function WaitingNote({ children }: { readonly children: string }) {
  const { palette } = useTheme();

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { alignItems: "center", justifyContent: "center" },
      ]}
    >
      <View
        style={{
          paddingVertical: spacing[2],
          paddingHorizontal: spacing[3],
          backgroundColor: palette.paperCard,
          borderRadius: radii.base,
        }}
      >
        <Text style={[type.note, { color: palette.ink2, textAlign: "center" }]}>
          {children}
        </Text>
      </View>
    </View>
  );
}
