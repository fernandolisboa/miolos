import { spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { copy } from "../copy";
import { useTheme } from "../theme";
import { BackLink, type BackTarget } from "../ui/back-link";
import { Desk } from "../ui/desk";
import { type } from "../ui/type";
import { Wordmark } from "../ui/wordmark";

export function ArchivePage({
  back,
  kicker,
  title,
  lead,
  children,
}: {
  readonly back: BackTarget;
  readonly kicker?: string;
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
          <Wordmark label={copy.wordmark} />
        </View>
        {title === undefined ? null : (
          <View style={{ marginTop: spacing[5] }}>
            {kicker === undefined ? null : (
              <Text
                style={[
                  type.kicker,
                  { marginBottom: spacing[2], color: palette.ink2 },
                ]}
              >
                {kicker}
              </Text>
            )}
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
                  { marginTop: spacing[4], color: palette.ink2 },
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
