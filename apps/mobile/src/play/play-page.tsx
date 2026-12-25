import { messages, routes } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import { memo, type ReactNode } from "react";
import { Text, View } from "react-native";

import { useTheme } from "../theme";
import { BackLink } from "../ui/back-link";
import { Desk } from "../ui/desk";
import { type } from "../ui/type";
import { TimerReadout } from "./timer-readout";

interface TopRowProps {
  readonly kicker?: string;
  readonly picker?: ReactNode;
  readonly clock?: number | undefined;
  readonly progress?: string;
  readonly progressLabel?: string;
}

export function PlayPage({
  title,
  onTouchStart,
  children,
  ...top
}: TopRowProps & {
  readonly title: ReactNode;
  readonly onTouchStart?: () => void;
  readonly children: ReactNode;
}) {
  return (
    <Desk>
      <View
        testID="play-frame"
        onTouchStart={onTouchStart}
        style={{
          flexGrow: 1,
          paddingTop: spacing[3],
          paddingHorizontal: spacing[4],
          paddingBottom: spacing[5],
        }}
      >
        <TopRow {...top} />
        {title === null ? null : (
          <View style={{ marginTop: 13, marginBottom: 7 }}>{title}</View>
        )}
        {children}
      </View>
    </Desk>
  );
}

const TopRow = memo(function TopRow({
  kicker,
  picker,
  clock,
  progress,
  progressLabel,
}: TopRowProps) {
  const { palette } = useTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing[3],
      }}
    >
      <BackLink
        href={routes.freePlay}
        label={messages.freePlay.back}
        accessibilityLabel={messages.freePlay.backToIndexAria}
      />
      {picker ?? (
        <Text style={[type.kicker, { color: palette.ink2 }]}>{kicker}</Text>
      )}
      {clock === undefined ? null : <TimerReadout elapsedMs={clock} />}
      {progress === undefined ? null : (
        <Text
          accessibilityLabel={progressLabel}
          style={[
            type.note,
            { color: palette.ink2, fontVariant: ["tabular-nums"] },
          ]}
        >
          {progress}
        </Text>
      )}
    </View>
  );
});
