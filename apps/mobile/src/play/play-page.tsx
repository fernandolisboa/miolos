import { spacing } from "@miolos/ui/tokens";
import { memo, type ReactNode } from "react";
import { View } from "react-native";

import { useTheme } from "../theme";
import { BackLink, TO_FREE_PLAY, type BackTarget } from "../ui/back-link";
import { Desk } from "../ui/desk";
import { type } from "../ui/type";
import { TimerReadout } from "./timer-readout";
import { Text, useTextFit } from "../ui/text";

interface TopRowProps {
  readonly back?: BackTarget;
  readonly kicker?: string | undefined;
  readonly picker?: ReactNode;
  readonly clock?: number | undefined;
  readonly progress?: string;
  readonly progressLabel?: string;
}

export function PlayPage({
  title,
  underTitle,
  onTouchStart,
  children,
  ...top
}: TopRowProps & {
  readonly title: ReactNode;
  readonly underTitle?: ReactNode;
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
          <View style={{ marginTop: 13, marginBottom: 7 }}>
            {title}
            {underTitle}
          </View>
        )}
        {children}
      </View>
    </Desk>
  );
}

const TopRow = memo(function TopRow({
  back = TO_FREE_PLAY,
  kicker,
  picker,
  clock,
  progress,
  progressLabel,
}: TopRowProps) {
  const { palette } = useTheme();
  const { stacked } = useTextFit();

  return (
    <View
      testID="top-row"
      style={{
        flexDirection: "row",
        flexWrap: stacked ? "wrap" : "nowrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing[3],
      }}
    >
      <BackLink {...back} />
      {picker ?? (
        <Text style={[type.kicker, { color: palette.ink2 }]}>
          {back.replacesKicker ? null : kicker}
        </Text>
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
