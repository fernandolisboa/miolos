import type { Game, StatsResponse } from "@miolos/core";
import { messages } from "@miolos/play/i18n";
import { gameStats } from "@miolos/play/stats/game-stats";
import { radii, spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { accentTint, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { Distribution } from "./distribution";
import { Histogram } from "./histogram";
import { StatRows } from "./stat-rows";
import { Text } from "../ui/text";

const TILTS = [-0.4, 0.4, 0.3, -0.3, -0.4, 0.4];
const TAPE_TILTS = [-4, 3, -3, 4, -4, 3];
const TAPE_WIDTH = 54;

export function GameStatsCard({
  game,
  place,
  stats,
}: {
  readonly game: Game;
  readonly place: number;
  readonly stats: StatsResponse | undefined;
}) {
  const { palette } = useTheme();
  const { kicker, name } = messages.games[game];
  const { rows, bars } = gameStats(game, stats);

  return (
    <View
      testID={`stats-${game}`}
      style={{ transform: [{ rotate: `${TILTS[place % TILTS.length]}deg` }] }}
    >
      <Raised
        offset={5}
        shadowColor={accentTint(palette, game, 0.22)}
        faceStyle={{
          paddingTop: spacing[8],
          paddingHorizontal: spacing[4],
          paddingBottom: spacing[4],
          backgroundColor: palette.paperCard,
          borderWidth: 1,
          borderColor: palette.line,
        }}
      >
        <Text style={[type.kicker, { color: palette.ink2 }]}>{kicker}</Text>
        <Text
          accessibilityRole="header"
          style={[
            type.dialogTitle,
            { marginTop: spacing[2], color: palette.ink },
          ]}
        >
          {name}
        </Text>
        <View
          aria-hidden={stats === undefined}
          style={{ gap: spacing[5], marginTop: spacing[5] }}
        >
          <StatRows rows={rows} />
          {game === "termo" ? (
            <Distribution accent={game} bars={bars} today="all" />
          ) : (
            <Histogram accent={game} bars={bars} today="all" />
          )}
        </View>
      </Raised>
      <View
        aria-hidden
        style={{
          position: "absolute",
          top: -9,
          left: "50%",
          marginLeft: -TAPE_WIDTH / 2,
          width: TAPE_WIDTH,
          height: 18,
          borderRadius: radii.tape,
          backgroundColor: accentTint(palette, game, 0.32),
          transform: [
            { rotate: `${TAPE_TILTS[place % TAPE_TILTS.length]}deg` },
          ],
        }}
      />
    </View>
  );
}
