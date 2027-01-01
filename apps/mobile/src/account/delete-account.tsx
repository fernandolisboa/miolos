import { messages } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import { useState, type ReactElement } from "react";
import { View } from "react-native";

import { copy } from "../copy";
import { useAnnouncement } from "../play/use-announcement";
import { useTheme } from "../theme";
import { ConfirmAction } from "../ui/confirm-action";
import { Line } from "../ui/line";
import { SectionHeading } from "../ui/section-heading";
import { Text } from "../ui/text";
import { type } from "../ui/type";
import { deleteAccountHere } from "./end-account";

const words = messages.deleteAccount;

const SAID = {
  deleted: `${words.done} ${words.doneNote}`,
  gone: copy.deleteAccount.gone,
} as const;

export function DeleteAccount(): ReactElement {
  const { palette } = useTheme();
  const [end, setEnd] = useState<keyof typeof SAID | null>(null);
  useAnnouncement(end && SAID[end]);

  return (
    <View
      style={{
        marginTop: spacing[8],
        paddingTop: spacing[6],
        borderTopWidth: 1,
        borderTopColor: palette.line,
      }}
    >
      <SectionHeading>{words.heading}</SectionHeading>
      <Line>{words.explain}</Line>
      {end === "deleted" ? (
        <>
          <Text
            style={[
              type.invitation,
              { fontSize: 19, marginTop: spacing[4], color: palette.ink },
            ]}
          >
            {words.done}
          </Text>
          <Line>{words.doneNote}</Line>
        </>
      ) : end === "gone" ? (
        <Line>{copy.deleteAccount.gone}</Line>
      ) : (
        <ConfirmAction
          labels={words}
          run={async () => {
            const outcome = await deleteAccountHere();
            if (outcome === "failed") {
              return false;
            }
            setEnd(outcome);
            return true;
          }}
        />
      )}
    </View>
  );
}
