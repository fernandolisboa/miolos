import { GAMES } from "@miolos/core";
import { freePlayRoutes, messages } from "@miolos/play/i18n";
import { spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { PageFrame } from "../ui/page-frame";
import { PaperLink } from "../ui/paper-link";

const TILTS = [-0.4, 0.4, -0.3, 0.3, -0.4, 0.3, -0.3];
const TAPE_TILTS = [-4, 3, -3, 4, -4, 3, -3];

export function FreePlayIndex() {
  return (
    <PageFrame title={messages.freePlay.title} lead={messages.freePlay.lead}>
      <View style={{ marginTop: 26, gap: spacing[4] }}>
        {GAMES.map((game, index) => (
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
    </PageFrame>
  );
}
