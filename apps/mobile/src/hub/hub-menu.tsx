import { messages, routes } from "@miolos/play/i18n";
import { radii, shadows, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { router, type Href } from "expo-router";
import { useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type HostInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { alpha, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { Text } from "../ui/text";

const words = messages.hoje.menu;

const LINKS: readonly (readonly [string, Href])[] = [
  [words.stats, routes.stats],
  [words.settings, routes.settings],
];

export function HubMenu() {
  const { palette } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const button = useRef<HostInstance>(null);
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
  const open = at !== null;
  const close = () => {
    setAt(null);
  };

  // A panel over the cards takes no touches on Android when it hangs outside its
  // parent, so it is a Modal, placed by where the button is in the window.
  const show = () => {
    setAt({ top: 0, right: spacing[5] });
    button.current?.measureInWindow((x, y, w, h) => {
      setAt({ top: y + h + spacing[2], right: width - x - w });
    });
  };

  return (
    <>
      <Pressable
        ref={button}
        accessibilityRole="button"
        accessibilityLabel={words.label}
        accessibilityState={{ expanded: open }}
        onPress={show}
      >
        <Raised
          offset={shadows.sm}
          shadowColor={alpha(palette.ink, 0.1)}
          faceStyle={{
            width: touchTargetMin,
            height: touchTargetMin,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: palette.paperCard,
            borderWidth: 1.5,
            borderColor: open ? palette.ink : palette.line,
          }}
        >
          <View aria-hidden>
            <Svg width={20} height={20} viewBox="0 0 20 20">
              <Path
                d="M3 5.5h14M3 10h14M3 14.5h14"
                stroke={palette.ink}
                strokeWidth={1.75}
                strokeLinecap="round"
              />
            </Svg>
          </View>
        </Raised>
      </Pressable>
      {at === null ? null : (
        <Modal
          testID="hub-menu-modal"
          visible
          transparent
          statusBarTranslucent
          navigationBarTranslucent
          onRequestClose={close}
        >
          <Pressable
            testID="hub-menu-backdrop"
            accessible={false}
            onPress={close}
            style={StyleSheet.absoluteFill}
          />
          <View
            accessibilityViewIsModal
            onAccessibilityEscape={close}
            style={{ position: "absolute", minWidth: 200, ...at }}
          >
            <Raised
              offset={shadows.md}
              shadowColor={alpha(palette.accentApp, 0.25)}
              faceStyle={{
                paddingVertical: spacing[2],
                backgroundColor: palette.paperCard,
                borderWidth: 1,
                borderColor: palette.line,
                borderRadius: radii.base,
              }}
            >
              <ScrollView
                testID="hub-menu-scroll"
                bounces={false}
                style={{
                  maxHeight: Math.max(
                    touchTargetMin,
                    height - at.top - insets.bottom - spacing[8],
                  ),
                }}
              >
                {LINKS.map(([label, href]) => (
                  <Pressable
                    key={label}
                    accessibilityRole="link"
                    accessibilityLabel={label}
                    onPress={() => {
                      close();
                      router.push(href);
                    }}
                    style={{
                      minHeight: touchTargetMin,
                      justifyContent: "center",
                      paddingHorizontal: spacing[5],
                    }}
                  >
                    <Text style={[type.doneGame, { color: palette.ink }]}>
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </Raised>
          </View>
        </Modal>
      )}
    </>
  );
}
