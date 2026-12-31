import { spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { View } from "react-native";

import { copy } from "../copy";
import { useTheme } from "../theme";
import { BackLink, TO_HOJE } from "./back-link";
import { Desk } from "./desk";
import { type } from "./type";
import { Wordmark } from "./wordmark";
import { Text } from "./text";

export function PageFrame({
  title,
  lead,
  children,
}: {
  readonly title: string;
  readonly lead?: string;
  readonly children: ReactNode;
}) {
  const { palette } = useTheme();

  return (
    <Desk>
      <View
        style={{
          paddingTop: spacing[5],
          paddingHorizontal: spacing[5],
          paddingBottom: spacing[6],
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing[3],
          }}
        >
          <BackLink {...TO_HOJE} />
          <Wordmark label={copy.wordmark} />
        </View>
        <View style={{ marginTop: spacing[5] }}>
          {/* A word wider than the page at 2x would break inside itself. */}
          <Text
            accessibilityRole="header"
            adjustsFontSizeToFit
            numberOfLines={title.includes(" ") ? 2 : 1}
            style={[type.screenTitle, { color: palette.ink }]}
          >
            {title}
          </Text>
          {lead === undefined ? null : (
            <Text
              style={[
                type.note,
                { marginTop: spacing[3], color: palette.ink2 },
              ]}
            >
              {lead}
            </Text>
          )}
        </View>
        {children}
      </View>
    </Desk>
  );
}
