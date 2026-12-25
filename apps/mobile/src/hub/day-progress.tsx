import { dayMarkOf, type Game } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { completedGames, type DayEntry } from "@miolos/play/play/day-state";
import { radii, spacing } from "@miolos/ui/tokens";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { useTheme } from "../theme";
import { type } from "../ui/type";

const LINEUP: ReadonlySet<Game> = new Set(DAY_GAMES);

export function DayProgress({
  entries,
}: {
  readonly entries: Readonly<Record<Game, DayEntry>>;
}) {
  const won = completedGames(entries);
  const mark = dayMarkOf(won, LINEUP);

  return (
    <>
      <MetaText>
        {messages.hoje.completedOfTotal(won.size, DAY_GAMES.length)}
      </MetaText>
      {mark === undefined ? null : <DayMark mark={mark} />}
    </>
  );
}

export function MetaText({ children }: { readonly children: string }) {
  const { palette } = useTheme();

  return (
    <Text
      style={[
        type.note,
        {
          fontSize: 12,
          lineHeight: 18,
          fontVariant: ["tabular-nums"],
          color: palette.ink2,
        },
      ]}
    >
      {children}
    </Text>
  );
}

function DayMark({
  mark,
}: {
  readonly mark: keyof typeof messages.dayMark;
}): ReactNode {
  const { palette } = useTheme();
  const perfect = mark === "perfect";
  const line = { borderColor: palette.ink, borderRadius: radii.cell };

  return (
    <View
      testID={`day-mark-${mark}`}
      style={[
        line,
        { transform: [{ rotate: "-2deg" }] },
        perfect ? { borderWidth: 1, padding: 1 } : null,
      ]}
    >
      <View
        style={[
          line,
          { borderWidth: perfect ? 1 : 1.5, paddingVertical: 2 },
          { paddingHorizontal: spacing[2] - 1 },
        ]}
      >
        <Text style={[type.kicker, { color: palette.ink }]}>
          {messages.dayMark[mark]}
        </Text>
      </View>
    </View>
  );
}
