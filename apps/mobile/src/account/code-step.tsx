import type { AttachRequest } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { spacing, touchTargetMin } from "@miolos/ui/tokens";
import { useState } from "react";
import { Platform, View } from "react-native";

import { copy } from "../copy";
import { useAnnouncement } from "../play/use-announcement";
import { useTheme } from "../theme";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { Line } from "../ui/line";
import { Text, useTextFit } from "../ui/text";
import { type } from "../ui/type";
import { requestCode, type SignIn } from "./sign-in";

const words = copy.signIn;
const DIGITS = 8;

const REFUSALS = {
  missing: words.missing,
  wrong: words.wrong,
  expired: words.expired,
  "two-accounts": words.twoAccounts,
  failed: words.failed,
  "not-sent": words.notSent,
  "rate-limited": messages.attach.errors.rateLimited,
} as const;

type Refusal = keyof typeof REFUSALS;

export function CodeStep({
  request,
  busy,
  onEnter,
  onAlreadyAttached,
  onLeave,
}: {
  readonly request: AttachRequest;
  readonly busy: boolean;
  readonly onEnter: (
    code: string,
  ) => Promise<Exclude<
    SignIn,
    "merged" | "attached" | "already-attached"
  > | null>;
  readonly onAlreadyAttached: () => void;
  readonly onLeave: () => void;
}) {
  const { palette } = useTheme();
  const { scale } = useTextFit();
  const [code, setCode] = useState("");
  const [sends, setSends] = useState(0);
  const [sending, setSending] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const sent = words.sent(request.email);
  useAnnouncement(sent, sends);
  useAnnouncement(refusal && REFUSALS[refusal]);

  const enter = async () => {
    if (busy || sending) {
      return;
    }
    if (code.length < DIGITS) {
      setRefusal("missing");
      return;
    }
    setRefusal(null);
    setRefusal(await onEnter(code));
  };

  const sendAgain = async () => {
    setSending(true);
    setRefusal(null);
    const result = await requestCode(request);
    setSending(false);
    if (result === "sent") {
      setCode("");
      setSends(sends + 1);
    } else if (result === "already-attached") {
      onAlreadyAttached();
    } else {
      setRefusal(result ?? "not-sent");
    }
  };

  return (
    <>
      <Line>{sent}</Line>
      <Text
        aria-hidden
        style={[type.kicker, { marginTop: spacing[4], color: palette.ink2 }]}
      >
        {words.codeLabel}
      </Text>
      <Field
        testID="sign-in-code"
        label={words.codeLabel}
        value={code}
        onChangeText={(text) => {
          setCode(text.replace(/\D/g, "").slice(0, DIGITS));
        }}
        onSubmitEditing={() => {
          void enter();
        }}
        autoFocus
        keyboardType="number-pad"
        autoComplete={Platform.OS === "ios" ? "one-time-code" : "email-otp"}
        style={{
          minHeight: touchTargetMin * scale,
          marginTop: spacing[2],
          fontSize: 22,
          letterSpacing: 2,
          fontVariant: ["tabular-nums"],
        }}
      />
      {refusal === null ? null : <Line>{REFUSALS[refusal]}</Line>}
      <View style={{ alignItems: "flex-start", marginTop: spacing[4] }}>
        <Button
          variant="ink"
          label={busy ? words.entering : words.enter}
          disabled={busy || sending}
          onPress={() => {
            void enter();
          }}
        />
      </View>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          columnGap: spacing[4],
          marginTop: spacing[3],
        }}
      >
        <Button
          variant="quiet"
          label={sending ? messages.attach.sending : words.again}
          disabled={busy || sending}
          onPress={() => {
            void sendAgain();
          }}
        />
        <Button
          variant="quiet"
          label={words.otherEmail}
          disabled={busy || sending}
          onPress={onLeave}
        />
      </View>
    </>
  );
}
