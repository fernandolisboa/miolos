import type { Accent } from "@miolos/ui/accents";
import { shadows, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { accentTint, useTheme } from "../theme";
import { Raised } from "./raised";

export function SheetFrame({
  name,
  visible,
  accent,
  onClose,
  children,
}: {
  readonly name: string;
  readonly visible: boolean;
  readonly accent: Accent;
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      testID={`${name}-modal`}
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        testID={`${name}-backdrop`}
        accessible={false}
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View
        testID={`${name}-sheet`}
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
          {children}
        </Raised>
      </View>
    </Modal>
  );
}
