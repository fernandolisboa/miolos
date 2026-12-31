import { spacing } from "@miolos/ui/tokens";
import { useEffect, useRef, type ComponentRef } from "react";
import { AccessibilityInfo, Linking, View } from "react-native";

import { copy } from "../copy";
import { appPlatform } from "../platform/request";
import { useTheme } from "../theme";
import { Button } from "../ui/button";
import { Desk } from "../ui/desk";
import { type } from "../ui/type";
import { Wordmark } from "../ui/wordmark";
import { storeUrl } from "./store";
import { Text } from "../ui/text";

export function UpdateScreen() {
  const { palette } = useTheme();
  const title = useRef<ComponentRef<typeof Text>>(null);
  const os = appPlatform();

  useEffect(() => {
    if (title.current !== null) {
      AccessibilityInfo.sendAccessibilityEvent(title.current, "focus");
    }
  }, []);

  return (
    <Desk>
      <View
        style={{
          flexGrow: 1,
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: spacing[5],
          paddingVertical: spacing[6],
          gap: spacing[6],
        }}
      >
        <Wordmark label={copy.wordmark} />
        <Text
          ref={title}
          accessibilityRole="header"
          style={[
            type.screenTitle,
            { color: palette.ink, textAlign: "center" },
          ]}
        >
          {copy.update.title}
        </Text>
        <Text style={[type.body, { color: palette.ink2, textAlign: "center" }]}>
          {copy.update.body}
        </Text>
        <View style={{ alignSelf: "stretch" }}>
          <Button
            variant="ink"
            label={copy.update.open[os]}
            onPress={() => {
              // A device with no store rejects; the button stays for another try.
              void Linking.openURL(storeUrl[os]).catch(() => {});
            }}
          />
        </View>
      </View>
    </Desk>
  );
}
