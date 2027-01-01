import type { AttachRequest } from "@miolos/core";
import { useAccountEmail } from "@miolos/play/account/use-account-email";
import { messages } from "@miolos/play/i18n";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { copy } from "../copy";
import { accountCount, useAccountCount } from "../platform/session";
import { useAnnouncement } from "../play/use-announcement";
import { Card } from "../ui/card";
import { ConfirmAction } from "../ui/confirm-action";
import { useTopOfDesk } from "../ui/desk";
import { Line } from "../ui/line";
import { Outcome } from "../ui/outcome";
import { SwitchRow } from "../ui/switch-row";
import { Text, useTextFit } from "../ui/text";
import { type } from "../ui/type";
import { CodeStep } from "./code-step";
import { EmailForm } from "./email-form";
import { signOutHere } from "./end-account";
import { expectsEmail, noteEmail } from "./phone-account";
import { forgetSentCode, readSentCode, signIn } from "./sign-in";

const words = messages.settings.account;
const { merged, attached } = messages.confirm;
// What an account with an e-mail takes, so the page below keeps still while it loads.
const ACCOUNT_HEIGHT = 350;

const ENDINGS = {
  merged: { title: merged.title, body: [merged.body] },
  attached: {
    title: attached.title,
    body: [attached.body, copy.signIn.siteToo],
  },
  "already-attached": { body: [messages.attach.errors.alreadyAttached] },
  left: { body: [copy.signOut.done] },
  detached: { body: [words.detach.done] },
} as const;

type Ending = keyof typeof ENDINGS;

// Never keyed on the account: a sign-in changes it, and the card has to say so.
export function EmailCard() {
  const account = useAccountCount();
  const [seen, setSeen] = useState(account);
  const [sent, setSent] = useState(readSentCode);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<{ ending: Ending; at: number } | null>(null);
  const [turn, setTurn] = useState(0);
  const top = useTopOfDesk(turn);
  if (account !== seen) {
    setSeen(account);
    if (!busy) {
      setSent(readSentCode());
    }
  }
  const ending = last?.at === account ? last.ending : null;

  const go = (request: AttachRequest | undefined, next: Ending | null) => {
    setSent(request);
    setLast(next && { ending: next, at: accountCount() });
    setTurn((before) => before + 1);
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
      go(undefined, result);
      return null;
    }
    return result;
  };

  return (
    <View ref={top}>
      <Card heading={words.heading}>
        {ending === null ? null : <Outcome {...ENDINGS[ending]} />}
        {sent === undefined || ending !== null ? (
          <AccountEmail
            key={account}
            onSent={(request) => {
              go(request, null);
            }}
            onEnd={(next) => {
              // Its session may have died meanwhile, and then no e-mail was removed.
              if (next === "left" || accountCount() === account) {
                go(undefined, next);
              }
            }}
          />
        ) : (
          <CodeStep
            request={sent}
            busy={busy}
            onEnter={enter}
            onAlreadyAttached={() => {
              go(undefined, "already-attached");
            }}
            onLeave={() => {
              forgetSentCode();
              go(undefined, null);
            }}
          />
        )}
      </Card>
    </View>
  );
}

function AccountEmail({
  onSent,
  onEnd,
}: {
  readonly onSent: (request: AttachRequest) => void;
  readonly onEnd: (ending: "left" | "detached" | "already-attached") => void;
}) {
  const { account, detach, dropEmail, refresh, reminder } = useAccountEmail();
  const { scale } = useTextFit();
  const email = account?.email;
  useAnnouncement(reminder.failed ? words.reminderError : null);
  useEffect(() => {
    if (email !== undefined) {
      noteEmail(email !== null);
    }
  }, [email]);

  if (!email) {
    if (!account && expectsEmail()) {
      return account === null ? (
        <Line>{words.unavailable}</Line>
      ) : (
        <View
          testID="account-room"
          style={{ minHeight: ACCOUNT_HEIGHT * scale }}
        />
      );
    }
    return (
      <EmailForm
        onSent={onSent}
        onAlreadyAttached={() => {
          void refresh();
          onEnd("already-attached");
        }}
      />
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
      {reminder.failed ? <Line quiet>{words.reminderError}</Line> : null}
      <Line quiet>{words.lostDevice}</Line>
      <ConfirmAction
        labels={copy.signOut}
        run={async () => {
          const end = await signOutHere();
          if (end === "no-email") {
            dropEmail();
            onEnd("detached");
          } else if (end === "out") {
            onEnd("left");
          }
          return end !== "failed";
        }}
      />
      <ConfirmAction
        labels={words.detach}
        run={async () => {
          const done = await detach();
          if (done) {
            onEnd("detached");
          }
          return done;
        }}
      />
    </>
  );
}
