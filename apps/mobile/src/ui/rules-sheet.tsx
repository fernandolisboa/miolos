import type { Accent } from "@miolos/ui/accents";
import { shadows, spacing } from "@miolos/ui/tokens";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { accentTint, useTheme } from "../theme";
import { Raised } from "./raised";
import { type } from "./type";

export function RulesSheet({
  visible,
  text,
  accent,
  onClose,
}: {
  readonly visible: boolean;
  readonly text: string;
  readonly accent: Accent;
  readonly onClose: () => void;
}) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      testID="rules-modal"
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        testID="rules-backdrop"
        accessible={false}
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        style={{
          // Lets a tap in the gutter around the sheet reach the backdrop.
          pointerEvents: "box-none",
          width: "100%",
          maxWidth: 544 + 2 * spacing[3],
          alignSelf: "center",
          paddingTop: insets.top + spacing[3],
          paddingHorizontal: spacing[3],
        }}
      >
        <Raised
          offset={shadows.md}
          shadowColor={accentTint(palette, accent, 0.22)}
          faceStyle={{
            padding: spacing[4],
            backgroundColor: palette.paperCard,
            borderWidth: 1,
            borderColor: palette.line,
          }}
        >
          <Text style={[type.note, { color: palette.ink }]}>{text}</Text>
        </Raised>
      </View>
    </Modal>
  );
}
