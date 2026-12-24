import { freePlayRoutes, messages, routes } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import { Text, View } from "react-native";

import { copy } from "../copy";
import { useTheme } from "../theme";
import { BackLink } from "../ui/back-link";
import { Desk } from "../ui/desk";
import { PaperLink } from "../ui/paper-link";
import { type } from "../ui/type";
import { Wordmark } from "../ui/wordmark";
import { NATIVE_GAMES } from "./native-games";

const TILTS = [-0.4, 0.4, -0.3, 0.3, -0.4, 0.3, -0.3];
const TAPE_TILTS = [-4, 3, -3, 4, -4, 3, -3];

export function FreePlayIndex() {
  const { palette } = useTheme();

  return (
    <Desk>
      <View
        style={{
          paddingTop: spacing[5],
          paddingHorizontal: spacing[5],
          paddingBottom: spacing[6],
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing[3],
          }}
        >
          <BackLink
            href={routes.home}
            label={messages.play.back}
            accessibilityLabel={messages.play.backAria}
          />
          <Wordmark label={copy.wordmark} />
        </View>
        <View style={{ marginTop: spacing[5] }}>
          <Text
            accessibilityRole="header"
            style={[type.screenTitle, { color: palette.ink }]}
          >
            {messages.freePlay.title}
          </Text>
          <Text
            style={[type.note, { marginTop: spacing[3], color: palette.ink2 }]}
          >
            {messages.freePlay.lead}
          </Text>
        </View>
        <View style={{ marginTop: 26, gap: spacing[4] }}>
          {NATIVE_GAMES.map((game, index) => (
            <PaperLink
              key={game}
              variant="game"
              accent={game}
              href={freePlayRoutes[game]}
              kicker={messages.games[game].kicker}
              title={messages.games[game].name}
              lead={
                messages.freePlay.descriptions[game] ??
                messages.games[game].description
              }
              tilt={TILTS[index]!}
              tapeTilt={TAPE_TILTS[index]!}
            />
          ))}
        </View>
      </View>
    </Desk>
  );
}
