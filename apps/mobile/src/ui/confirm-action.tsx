import { shadows, spacing } from "@miolos/ui/tokens";
import { useState } from "react";
import { View } from "react-native";

import { useAnnouncement } from "../play/use-announcement";
import { alpha, useTheme } from "../theme";
import { Button } from "./button";
import { Line } from "./line";
import { Raised } from "./raised";
import { Text } from "./text";
import { type } from "./type";

type Phase = "idle" | "confirming" | "running" | "error";

export function ConfirmAction({
  labels,
  run,
}: {
  readonly labels: {
    readonly start: string;
    readonly confirmTitle: string;
    readonly confirmBody: string;
    readonly confirm: string;
    readonly cancel: string;
    readonly busy: string;
    readonly error: string;
  };
  readonly run: () => Promise<boolean>;
}) {
  const { palette } = useTheme();
  const [phase, setPhase] = useState<Phase>("idle");
  useAnnouncement(phase === "error" ? labels.error : null);
  const running = phase === "running";

  const act = () => {
    setPhase("running");
    void run().then((done) => {
      setPhase(done ? "idle" : "error");
    });
  };

  if (phase === "idle") {
    return (
      <View style={{ alignItems: "flex-start", marginTop: spacing[4] }}>
        <Button
          variant="outline"
          label={labels.start}
          onPress={() => {
            setPhase("confirming");
          }}
        />
      </View>
    );
  }

  if (phase === "error") {
    return (
      <View style={{ alignItems: "flex-start" }}>
        <Line>{labels.error}</Line>
        <View style={{ marginTop: spacing[4] }}>
          <Button variant="outline" label={labels.confirm} onPress={act} />
        </View>
      </View>
    );
  }

  return (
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
        <Text style={[type.cardTitle, { fontSize: 19, color: palette.ink }]}>
          {labels.confirmTitle}
        </Text>
        <Line>{labels.confirmBody}</Line>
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
            label={running ? labels.busy : labels.confirm}
            disabled={running}
            onPress={act}
          />
          <Button
            variant="quiet"
            label={labels.cancel}
            disabled={running}
            onPress={() => {
              setPhase("idle");
            }}
          />
        </View>
      </Raised>
    </View>
  );
}
