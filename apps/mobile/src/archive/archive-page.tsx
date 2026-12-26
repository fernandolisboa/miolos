import { messages } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { useTheme } from "../theme";
import { BackLink, type BackTarget } from "../ui/back-link";
import { Desk } from "../ui/desk";
import { type } from "../ui/type";

export function ArchivePage({
  back,
  title,
  lead,
  children,
}: {
  readonly back: BackTarget;
  readonly title: string | undefined;
  readonly lead?: string | undefined;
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
          <BackLink {...back} />
          <Text style={[type.kicker, { color: palette.ink2 }]}>
            {messages.archive.title}
          </Text>
        </View>
        {title === undefined ? null : (
          <View style={{ marginTop: spacing[5] }}>
            <Text
              accessibilityRole="header"
              style={[type.screenTitle, { color: palette.ink }]}
            >
              {title}
            </Text>
            {lead === undefined ? null : (
              <Text
                style={[
                  type.body,
                  { marginTop: spacing[3], color: palette.ink2 },
                ]}
              >
                {lead}
              </Text>
            )}
          </View>
        )}
        {children}
      </View>
    </Desk>
  );
}
