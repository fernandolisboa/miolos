import { routes } from "@miolos/play/i18n";
import { hasConcludedRecord } from "@miolos/play/play/play-record";
import { radii, shadows, spacing, touchTargetMin } from "@miolos/ui/tokens";
import { router, useIsFocused } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { readPhoneAccount } from "../account/phone-account";
import { readSentCode } from "../account/sign-in";
import { copy } from "../copy";
import { useAccountCount } from "../platform/session";
import { alpha, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { Text } from "../ui/text";
import { type } from "../ui/type";

function stripNow(): string | null {
  const account = readPhoneAccount();
  // Read first: it also drops an expired address.
  const waiting = readSentCode() !== undefined || account === "entering";
  if (account === "ended") {
    return copy.fromSite.ended;
  }
  const invited = waiting || (account === undefined && !hasConcludedRecord());
  return invited ? copy.fromSite.invite : null;
}

// Read again on a visit or a new account only, so it never moves the cards under a finger.
function useStrip(): string | null {
  const visit = `${useIsFocused()} ${useAccountCount()}`;
  const [strip, setStrip] = useState(() => ({ visit, text: stripNow() }));
  if (visit !== strip.visit) {
    setStrip({ visit, text: stripNow() });
  }
  return strip.text;
}

export function FromSite() {
  const { palette } = useTheme();
  const text = useStrip();

  if (text === null) {
    return null;
  }

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={text}
      onPress={() => {
        router.push(routes.settings);
      }}
      style={{ marginTop: 26, transform: [{ rotate: "-0.3deg" }] }}
    >
      {({ pressed }) => (
        <>
          <Raised
            offset={shadows.sm}
            shadowColor={alpha(palette.accentApp, 0.25)}
            travel={1}
            pressed={pressed}
            faceStyle={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing[3],
              minHeight: touchTargetMin,
              paddingVertical: spacing[3],
              paddingHorizontal: spacing[4],
              backgroundColor: palette.paperCard,
              borderWidth: 1,
              borderColor: palette.line,
            }}
          >
            <Text style={[type.body, { flex: 1, color: palette.ink }]}>
              {text}
            </Text>
            <View
              style={{
                width: 7.5,
                height: 7.5,
                borderRightWidth: 1.5,
                borderBottomWidth: 1.5,
                borderColor: palette.ink,
                transform: [{ rotate: "-45deg" }],
              }}
            />
          </Raised>
          <View
            testID="tape"
            style={{
              position: "absolute",
              top: -7,
              left: 22,
              width: 42,
              height: 14,
              borderRadius: radii.tape,
              backgroundColor: alpha(palette.accentApp, 0.32),
              transform: [{ rotate: "-4deg" }],
            }}
          />
        </>
      )}
    </Pressable>
  );
}
