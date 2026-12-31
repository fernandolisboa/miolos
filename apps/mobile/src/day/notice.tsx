import { radii, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { View } from "react-native";

import { useAnnouncement } from "../play/use-announcement";
import { useTheme } from "../theme";
import { type } from "../ui/type";
import { Text } from "../ui/text";

export function Notice({
  text,
  quiet = false,
  children,
}: {
  readonly text: string;
  readonly quiet?: boolean;
  readonly children?: ReactNode;
}) {
  const { palette } = useTheme();
  useAnnouncement(quiet ? null : text);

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
