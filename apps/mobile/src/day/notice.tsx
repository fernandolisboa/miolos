import { radii, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { useAnnouncement } from "../play/use-announcement";
import { useTheme } from "../theme";
import { type } from "../ui/type";

export function Notice({
  text,
  children,
}: {
  readonly text: string;
  readonly children?: ReactNode;
}) {
  const { palette } = useTheme();
  useAnnouncement(text);

  return (
    <View
      testID="notice"
      style={{
        paddingVertical: spacing[2],
        paddingHorizontal: spacing[4],
        backgroundColor: palette.paperCard,
        borderWidth: 1.5,
        borderStyle: "dashed",
        borderColor: palette.accentApp,
        borderRadius: radii.base,
      }}
    >
      <Text style={[type.note, { color: palette.ink }]}>{text}</Text>
      {children}
    </View>
  );
}
