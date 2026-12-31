import type { Accent } from "@miolos/ui/accents";
import { shadows, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { accentTint, useTheme } from "../theme";
import { Raised } from "./raised";

// What the sheet's padding and its card's add above and below what scrolls.
const AROUND_SCROLL = 2 * (spacing[3] + spacing[4]);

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
  const { height } = useWindowDimensions();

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
          <ScrollView
            testID={`${name}-scroll`}
            bounces={false}
            style={{
              flexGrow: 0,
              maxHeight: height - insets.top - insets.bottom - AROUND_SCROLL,
            }}
          >
            {children}
          </ScrollView>
        </Raised>
      </View>
    </Modal>
  );
}
