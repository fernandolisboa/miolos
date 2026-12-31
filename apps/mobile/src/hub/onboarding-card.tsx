import { messages } from "@miolos/play/i18n";
import { useOnboarding } from "@miolos/play/onboarding/use-onboarding-state";
import { radii, shadows, spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { alpha, useTheme } from "../theme";
import { Button } from "../ui/button";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { Text } from "../ui/text";

const { invitation, lead, rollover, noAccount } = messages.onboarding;

export function OnboardingCard() {
  const { palette } = useTheme();
  const { visible, dismiss } = useOnboarding();

  if (!visible) {
    return null;
  }

  return (
    <View
      testID="onboarding"
      style={{ marginTop: spacing[6], transform: [{ rotate: "-0.3deg" }] }}
    >
      <Raised
        offset={shadows.sm}
        shadowColor={alpha(palette.accentApp, 0.25)}
        faceStyle={{
          alignItems: "flex-start",
          paddingTop: spacing[5],
          paddingHorizontal: 18,
          paddingBottom: spacing[4],
          backgroundColor: palette.paperCard,
          borderWidth: 1,
          borderColor: palette.line,
        }}
      >
        <Text
          accessibilityRole="header"
          style={[type.invitation, { color: palette.ink }]}
        >
          {invitation}
        </Text>
        {[lead, rollover, noAccount].map((line) => (
          <Text
            key={line}
            style={[type.body, { marginTop: spacing[2], color: palette.ink2 }]}
          >
            {line}
          </Text>
        ))}
        <View style={{ marginTop: spacing[4] }}>
          <Button
            variant="quiet"
            label={messages.onboarding.dismiss}
            onPress={dismiss}
          />
        </View>
      </Raised>
      <View
        testID="tape"
        style={{
          position: "absolute",
          top: -9,
          left: 26,
          width: 54,
          height: 18,
          borderRadius: radii.tape,
          backgroundColor: alpha(palette.accentApp, 0.32),
          transform: [{ rotate: "-4deg" }],
        }}
      />
    </View>
  );
}
