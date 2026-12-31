import type { Game } from "@miolos/core";
import type { DoneView } from "@miolos/play/hub/done-summary";
import { messages, playRoutes } from "@miolos/play/i18n";
import { accentKey } from "@miolos/ui/accents";
import { radii, shadows, spacing } from "@miolos/ui/tokens";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { alpha, useTheme } from "../theme";
import { Raised } from "../ui/raised";
import { type } from "../ui/type";
import { DoneChip, DoneResult } from "./done-chip";
import type { DoneViews } from "./use-done-views";
import { Text } from "../ui/text";

export function DoneToday({
  games,
  views,
}: {
  readonly games: readonly Game[];
  readonly views: DoneViews;
}) {
  const { palette } = useTheme();

  return (
    <View testID="done-today" style={{ marginTop: spacing[8], gap: 10 }}>
      <Text
        accessibilityRole="header"
        style={[
          type.kicker,
          {
            letterSpacing: type.kicker.fontSize * 0.14,
            color: palette.ink2,
          },
        ]}
      >
        {messages.hoje.doneToday}
      </Text>
      <Raised
        offset={shadows.sm}
        shadowColor={alpha(palette.ink, 0.1)}
        faceStyle={{
          backgroundColor: palette.paperCard,
          borderWidth: 1,
          borderColor: palette.line,
        }}
      >
        {games.map((game, index) => (
          <View
            key={game}
            testID={`done-${game}`}
            style={
              index === 0
                ? null
                : { borderTopWidth: 1, borderTopColor: palette.line }
            }
          >
            <DoneRow game={game} view={views(game)} />
          </View>
        ))}
      </Raised>
    </View>
  );
}

function DoneRow({
  game,
  view,
}: {
  readonly game: Game;
  readonly view: DoneView | undefined;
}) {
  const { palette } = useTheme();
  const { name } = messages.games[game];

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={view?.label ?? name}
      onPress={() => {
        router.push(playRoutes[game]);
      }}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignContent: "center",
        minHeight: 52,
        alignItems: "center",
        gap: 10,
        paddingVertical: spacing[2],
        paddingHorizontal: 14,
      }}
    >
      <View
        testID="done-swatch"
        style={{
          width: 10,
          height: 10,
          borderRadius: radii.tape,
          backgroundColor: palette[accentKey[game]],
        }}
      />
      <Text
        style={[
          type.doneGame,
          { flexGrow: 1, maxWidth: "100%", color: palette.ink },
        ]}
      >
        {name}
      </Text>
      {view?.result === undefined ? null : (
        <DoneResult>{view.result}</DoneResult>
      )}
      {view === undefined ? null : <DoneChip game={game}>{view.chip}</DoneChip>}
    </Pressable>
  );
}
