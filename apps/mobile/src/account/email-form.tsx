import type { AttachRequest } from "@miolos/core";
import { useAttachForm } from "@miolos/play/attach/use-attach-form";
import { messages, routes } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import { router } from "expo-router";
import { Keyboard, View } from "react-native";

import { copy } from "../copy";
import { useAnnouncement } from "../play/use-announcement";
import { useTheme } from "../theme";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { Line } from "../ui/line";
import { SwitchRow } from "../ui/switch-row";
import { Text } from "../ui/text";
import { TextLink } from "../ui/text-link";
import { type } from "../ui/type";
import { requestCode } from "./sign-in";

const words = messages.attach;
const { on, off } = messages.settings.games;

export function EmailForm({
  onSent,
  onAlreadyAttached,
}: {
  readonly onSent: (request: AttachRequest) => void;
  readonly onAlreadyAttached: () => void;
}) {
  const { palette } = useTheme();
  const form = useAttachForm(async (request) => {
    const result = await requestCode(request);
    if (result === "sent") {
      onSent(request);
    } else if (result === "already-attached") {
      onAlreadyAttached();
    }
    return result;
  });
  const sending = form.phase === "sending";
  const error =
    form.error === null
      ? null
      : form.error === "generic"
        ? copy.signIn.notSent
        : words.errors[form.error];
  useAnnouncement(error);

  return (
    <>
      <Line>{copy.signIn.lead}</Line>
      <Line quiet>{copy.signIn.goesAlong}</Line>
      <Text
        aria-hidden
        style={[type.kicker, { marginTop: spacing[4], color: palette.ink2 }]}
      >
        {words.emailLabel}
      </Text>
      <Field
        testID="sign-in-email"
        label={words.emailLabel}
        value={form.email}
        onChangeText={form.setEmail}
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        style={{ marginTop: spacing[2] }}
      />
      <SwitchRow
        text={words.recoveryLabel}
        checked={form.recovery}
        label={form.recovery ? on : off}
        onToggle={form.setRecovery}
      />
      <SwitchRow
        text={words.reminderLabel}
        checked={form.reminder}
        label={form.reminder ? on : off}
        onToggle={form.setReminder}
      />
      <Line quiet>{words.privacyLinkLead}</Line>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          columnGap: spacing[5],
        }}
      >
        {(
          [
            [words.privacyLinkLabel, routes.privacy],
            [words.termsLinkLabel, routes.terms],
          ] as const
        ).map(([label, href]) => (
          <TextLink
            key={href}
            label={label}
            quiet
            onPress={() => {
              router.push(href);
            }}
          />
        ))}
      </View>
      {error === null ? null : <Line>{error}</Line>}
      <View style={{ alignItems: "flex-start", marginTop: spacing[3] }}>
        <Button
          variant="ink"
          label={sending ? words.sending : copy.signIn.send}
          disabled={!form.recovery || sending}
          onPress={() => {
            Keyboard.dismiss();
            void form.submit();
          }}
        />
      </View>
    </>
  );
}
