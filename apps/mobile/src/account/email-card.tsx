import type { AttachRequest } from "@miolos/core";
import { useAccountEmail } from "@miolos/play/account/use-account-email";
import { messages } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import { useEffect, useState } from "react";

import { copy } from "../copy";
import { accountCount, useAccountCount } from "../platform/session";
import { useAnnouncement } from "../play/use-announcement";
import { Card } from "../settings/card";
import { useTheme } from "../theme";
import { ConfirmAction } from "../ui/confirm-action";
import { Line } from "../ui/line";
import { SwitchRow } from "../ui/switch-row";
import { Text } from "../ui/text";
import { type } from "../ui/type";
import { CodeStep } from "./code-step";
import { EmailForm } from "./email-form";
import { signOutHere } from "./end-account";
import { noteEmail, readPhoneAccount } from "./phone-account";
import { forgetSentCode, readSentCode, signIn } from "./sign-in";

const words = messages.settings.account;
const { merged, attached } = messages.confirm;

const ENDINGS = {
  merged: { title: merged.title, body: [merged.body] },
  attached: {
    title: attached.title,
    body: [attached.body, copy.signIn.siteToo],
  },
  "already-attached": {
    title: null,
    body: [messages.attach.errors.alreadyAttached],
  },
  left: { title: null, body: [copy.signOut.done] },
} as const;

type Ending = keyof typeof ENDINGS;

// Never keyed on the account: a sign-in changes it, and the card has to say so.
export function EmailCard() {
  const account = useAccountCount();
  const [seen, setSeen] = useState(account);
  const [sent, setSent] = useState(readSentCode);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<{ ending: Ending; at: number } | null>(null);
  if (account !== seen) {
    setSeen(account);
    if (!busy) {
      setSent(readSentCode());
    }
  }
  const ending = last?.at === account ? last.ending : null;

  const say = (next: Ending) => {
    setLast({ ending: next, at: accountCount() });
  };

  const enter = async (code: string) => {
    setBusy(true);
    const result = await signIn(code);
    setBusy(false);
    if (
      result === "merged" ||
      result === "attached" ||
      result === "already-attached"
    ) {
      setSent(undefined);
      say(result);
      return null;
    }
    return result;
  };

  return (
    <Card heading={words.heading}>
      {ending === null ? null : <EndingWords ending={ending} />}
      {sent === undefined || ending !== null ? (
        <AccountEmail
          key={account}
          onSent={(request) => {
            setLast(null);
            setSent(request);
          }}
          onLeft={() => {
            say("left");
          }}
        />
      ) : (
        <CodeStep
          request={sent}
          busy={busy}
          onEnter={enter}
          onAlreadyAttached={() => {
            forgetSentCode();
            setSent(undefined);
            say("already-attached");
          }}
          onLeave={() => {
            forgetSentCode();
            setSent(undefined);
          }}
        />
      )}
    </Card>
  );
}

function EndingWords({ ending }: { readonly ending: Ending }) {
  const { palette } = useTheme();
  const { title, body } = ENDINGS[ending];
  useAnnouncement([title, ...body].filter(Boolean).join(" "));

  return (
    <>
      {title === null ? null : (
        <Text
          style={[
            type.invitation,
            { fontSize: 19, marginTop: spacing[3], color: palette.ink },
          ]}
        >
          {title}
        </Text>
      )}
      {body.map((line) => (
        <Line key={line}>{line}</Line>
      ))}
    </>
  );
}

function AccountEmail({
  onSent,
  onLeft,
}: {
  readonly onSent: (request: AttachRequest) => void;
  readonly onLeft: () => void;
}) {
  const { account, detached, detach, refresh, reminder } = useAccountEmail();
  const email = account?.email;
  useAnnouncement(detached ? words.detach.done : null);
  useEffect(() => {
    if (email !== undefined) {
      noteEmail(email !== null);
    }
  }, [email]);

  if (!email) {
    // Before the answer the phone goes by what it knows, so the page does not jump.
    if (!account && readPhoneAccount() === "signed-in") {
      return account === null ? <Line>{words.unavailable}</Line> : null;
    }
    return (
      <>
        {detached ? <Line>{words.detach.done}</Line> : null}
        <EmailForm
          onSent={onSent}
          onAlreadyAttached={() => {
            void refresh();
          }}
        />
      </>
    );
  }

  return (
    <>
      <Line>
        {words.attached}{" "}
        <Text style={{ fontFamily: type.button.fontFamily }}>{email}</Text>
      </Line>
      <SwitchRow
        text={messages.attach.reminderLabel}
        checked={account.reminderConsent}
        disabled={reminder.busy}
        label={
          account.reminderConsent
            ? messages.settings.games.on
            : messages.settings.games.off
        }
        onToggle={(granted) => {
          void reminder.change(granted);
        }}
      />
      <ReminderError failed={reminder.failed} />
      <Line quiet>{words.lostDevice}</Line>
      <ConfirmAction
        labels={copy.signOut}
        run={async () => {
          const end = await signOutHere();
          if (end === "no-email") {
            await refresh();
          } else if (end === "out") {
            onLeft();
          }
          return end !== "failed";
        }}
      />
      <ConfirmAction labels={words.detach} run={detach} />
    </>
  );
}

function ReminderError({ failed }: { readonly failed: boolean }) {
  useAnnouncement(failed ? words.reminderError : null);
  return failed ? <Line quiet>{words.reminderError}</Line> : null;
}
