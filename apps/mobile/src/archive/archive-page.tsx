import { spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { View } from "react-native";

import { copy } from "../copy";
import { useTheme } from "../theme";
import { BackLink, type BackTarget } from "../ui/back-link";
import { Desk } from "../ui/desk";
import { type } from "../ui/type";
import { Wordmark } from "../ui/wordmark";
import { Text } from "../ui/text";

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
          <Wordmark label={copy.wordmark} />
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
