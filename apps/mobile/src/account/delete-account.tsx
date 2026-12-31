import { messages } from "@miolos/play/i18n";
import { shadows, spacing } from "@miolos/ui/tokens";
import { useState, type ReactElement, type ReactNode } from "react";
import { View } from "react-native";

import { copy } from "../copy";
import { useAnnouncement } from "../play/use-announcement";
import { alpha, useTheme } from "../theme";
import { Button } from "../ui/button";
import { Raised } from "../ui/raised";
import { SectionHeading } from "../ui/section-heading";
import { type } from "../ui/type";
import { deleteAccountHere } from "./end-account";
import { Text } from "../ui/text";

const words = messages.deleteAccount;

type Phase = "idle" | "confirming" | "running" | "error" | "done" | "gone";

const AFTER = { deleted: "done", gone: "gone", failed: "error" } as const;

const SAID: Partial<Record<Phase, string>> = {
  error: words.error,
  done: `${words.done} ${words.doneNote}`,
  gone: copy.deleteAccount.gone,
};

export function DeleteAccount(): ReactElement {
  const { palette } = useTheme();
  const [phase, setPhase] = useState<Phase>("idle");
  useAnnouncement(SAID[phase] ?? null);
  const running = phase === "running";

  const run = () => {
    setPhase("running");
    void deleteAccountHere().then((end) => {
      setPhase(AFTER[end]);
    });
  };

  return (
    <View
      style={{
        alignItems: "flex-start",
        marginTop: spacing[8],
        paddingTop: spacing[6],
        borderTopWidth: 1,
        borderTopColor: palette.line,
      }}
    >
      <SectionHeading>{words.heading}</SectionHeading>
      <Body>{words.explain}</Body>
      {phase === "done" ? (
        <>
          <Text
            style={[
              type.invitation,
              { fontSize: 19, marginTop: spacing[4], color: palette.ink },
            ]}
          >
            {words.done}
          </Text>
          <Body>{words.doneNote}</Body>
        </>
      ) : phase === "gone" ? (
        <Body>{copy.deleteAccount.gone}</Body>
      ) : phase === "idle" ? (
        <View style={{ marginTop: spacing[4] }}>
          <Button
            variant="outline"
            label={words.start}
            onPress={() => {
              setPhase("confirming");
            }}
          />
        </View>
      ) : phase === "error" ? (
        <>
          <Body>{words.error}</Body>
          <View style={{ marginTop: spacing[4] }}>
            <Button variant="outline" label={words.confirm} onPress={run} />
          </View>
        </>
      ) : (
        <View style={{ alignSelf: "stretch", marginTop: spacing[4] }}>
          <Raised
            offset={shadows.sm}
            shadowColor={alpha(palette.ink, 0.18)}
            faceStyle={{
              paddingVertical: spacing[4],
              paddingHorizontal: spacing[5],
              backgroundColor: palette.paperCard,
              borderWidth: 1,
              borderColor: palette.line,
            }}
          >
            <Text
              style={[type.cardTitle, { fontSize: 19, color: palette.ink }]}
            >
              {words.confirmTitle}
            </Text>
            <Body>{words.confirmBody}</Body>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                gap: spacing[4],
                marginTop: spacing[4],
              }}
            >
              <Button
                variant="confirm"
                label={running ? words.busy : words.confirm}
                disabled={running}
                onPress={run}
              />
              <Button
                variant="quiet"
                label={words.cancel}
                disabled={running}
                onPress={() => {
                  setPhase("idle");
                }}
              />
            </View>
          </Raised>
        </View>
      )}
    </View>
  );
}

function Body({ children }: { readonly children: ReactNode }) {
  const { palette } = useTheme();

  return (
    <Text
      style={[
        type.body,
        { marginTop: spacing[3], lineHeight: 22, color: palette.ink },
      ]}
    >
      {children}
    </Text>
  );
}
