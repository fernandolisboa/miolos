import type { Game, StatsResponse } from "@miolos/core";
import { closingLine, todayBar } from "@miolos/play/stats/result-stats";
import { guessBars, timeBars, timedRows } from "@miolos/play/stats/stats-bars";
import { spacing } from "@miolos/ui/tokens";
import { Text, View } from "react-native";

import { Distribution } from "../stats/distribution";
import { Histogram } from "../stats/histogram";
import { StatRows } from "../stats/stat-rows";
import { useTheme } from "../theme";
import { type } from "../ui/type";

export function ConclusionStats({
  game,
  date,
  stats,
  elapsedMs,
  lost,
}: {
  readonly game: Game;
  readonly date: string;
  readonly stats: StatsResponse | undefined;
  readonly elapsedMs: number | undefined;
  readonly lost: boolean;
}) {
  const { palette } = useTheme();
  const result = { game, date, stats, elapsedMs, lost };
  const today = todayBar(result);
  const closing = closingLine(result);

  return (
    <View
      testID="conclusion-stats"
      aria-hidden={stats === undefined}
      style={{ marginTop: game === "termo" ? spacing[6] : spacing[5] }}
    >
      {game === "termo" ? (
        <Distribution
          bars={guessBars(stats?.termo)}
          accent={game}
          today={today}
          blank={stats === undefined}
        />
      ) : (
        <>
          <StatRows rows={timedRows(game, stats?.[game])} />
          <View style={{ marginTop: spacing[5] }}>
            <Histogram
              bars={timeBars(game, stats?.[game])}
              accent={game}
              today={today}
            />
          </View>
        </>
      )}
      {closing === undefined ? null : (
        <Text
          style={[type.tagline, { marginTop: spacing[6], color: palette.ink2 }]}
        >
          {closing}
        </Text>
      )}
    </View>
  );
}
