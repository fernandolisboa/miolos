import { messages } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import { useState, type ReactElement } from "react";
import { View } from "react-native";

import { copy } from "../copy";
import { accountCount, useAccountCount } from "../platform/session";
import { useTheme } from "../theme";
import { ConfirmAction } from "../ui/confirm-action";
import { Line } from "../ui/line";
import { Outcome } from "../ui/outcome";
import { SectionHeading } from "../ui/section-heading";
import { deleteAccountHere } from "./end-account";

const words = messages.deleteAccount;

const ENDS = {
  deleted: { title: words.done, body: [words.doneNote] },
  gone: { body: [copy.deleteAccount.gone] },
} as const;

export function DeleteAccount(): ReactElement {
  const { palette } = useTheme();
  const account = useAccountCount();
  const [last, setLast] = useState<{
    readonly end: keyof typeof ENDS;
    readonly at: number;
  } | null>(null);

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
      {last?.at === account ? (
        <Outcome {...ENDS[last.end]} />
      ) : (
        <ConfirmAction
          labels={words}
          run={async () => {
            const end = await deleteAccountHere();
            if (end === "failed") {
              return false;
            }
            setLast({ end, at: accountCount() });
            return true;
          }}
        />
      )}
    </View>
  );
}
