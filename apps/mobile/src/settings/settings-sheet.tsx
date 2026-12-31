import { messages } from "@miolos/play/i18n";
import { gameRows, generalRows } from "@miolos/play/settings/game-settings";
import { useSettings, type SettingsGame } from "@miolos/play/settings/settings";
import { shadows, spacing } from "@miolos/ui/tokens";
import type { ReactElement } from "react";
import { Modal, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { alpha, useTheme } from "../theme";
import { Button } from "../ui/button";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { SettingRows } from "./setting-rows";
import { Text } from "../ui/text";

const copy = messages.settings.games;

export function SettingsSheet({
  game,
  clock,
  onClose,
}: {
  readonly game: SettingsGame;
  readonly clock: boolean;
  readonly onClose: () => void;
}): ReactElement {
  const { palette } = useTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const settings = useSettings();

  return (
    <Modal
      testID="settings-modal"
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingHorizontal: spacing[5],
          backgroundColor: alpha(palette.ink, 0.4),
        }}
      >
        <View style={{ width: "100%", maxWidth: 480 }}>
          <Raised
            offset={shadows.md}
            shadowColor={alpha(palette.ink, 0.18)}
            faceStyle={{
              backgroundColor: palette.paperCard,
              borderWidth: 1,
              borderColor: palette.line,
            }}
          >
            <ScrollView
              style={{
                maxHeight: height - insets.top - insets.bottom - spacing[8],
              }}
              contentContainerStyle={{
                paddingTop: spacing[5],
                paddingHorizontal: spacing[6],
                paddingBottom: spacing[4],
              }}
            >
              <Text
                accessibilityRole="header"
                style={[type.dialogTitle, { color: palette.ink }]}
              >
                {copy.dialog.title}
              </Text>
              <Text
                style={[
                  type.body,
                  {
                    marginTop: spacing[2],
                    marginBottom: spacing[4],
                    color: palette.ink2,
                  },
                ]}
              >
                {copy.dialog.note}
              </Text>
              <Legend text={copy.general} ruled={false} />
              <SettingRows rows={generalRows(settings, [game], clock)} />
              <Legend text={messages.games[game].name} ruled />
              <SettingRows rows={gameRows(settings, game)} />
              <View style={{ alignItems: "flex-start", marginTop: spacing[3] }}>
                <Button
                  variant="quiet"
                  label={copy.dialog.close}
                  onPress={onClose}
                />
              </View>
            </ScrollView>
          </Raised>
        </View>
      </View>
    </Modal>
  );
}

function Legend({
  text,
  ruled,
}: {
  readonly text: string;
  readonly ruled: boolean;
}) {
  const { palette } = useTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        marginBottom: ruled ? spacing[4] : 0,
      }}
    >
      <Text
        accessibilityRole="header"
        style={[
          type.note,
          {
            fontSize: 11,
            lineHeight: 17,
            letterSpacing: 11 * 0.14,
            textTransform: "uppercase",
            color: palette.ink2,
          },
        ]}
      >
        {text}
      </Text>
      {ruled ? (
        <View style={{ flex: 1, height: 1, backgroundColor: palette.line }} />
      ) : null}
    </View>
  );
}
