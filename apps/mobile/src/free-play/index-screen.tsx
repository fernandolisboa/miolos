import { freePlayDescription } from "@miolos/play/free-play/description";
import { freePlayRoutes, messages } from "@miolos/play/i18n";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import { spacing } from "@miolos/ui/tokens";
import { View } from "react-native";

import { GameThumbnail } from "../hub/game-thumbnail";
import { PageFrame } from "../ui/page-frame";
import { PaperLink } from "../ui/paper-link";

const TILTS = [-0.4, 0.4, -0.3, 0.3, -0.4, 0.3, -0.3];
const TAPE_TILTS = [-4, 3, -3, 4, -4, 3, -3];

export function FreePlayIndex() {
  return (
    <PageFrame title={messages.freePlay.title} lead={messages.freePlay.lead}>
      <View style={{ marginTop: 26, gap: spacing[4] }}>
        {DAY_GAMES.map((game, index) => (
          <PaperLink
            key={game}
            variant="game"
            accent={game}
            mark={<GameThumbnail game={game} />}
            href={freePlayRoutes[game]}
            kicker={messages.games[game].kicker}
            title={messages.games[game].name}
            lead={freePlayDescription(game)}
            tilt={TILTS[index]!}
            tapeTilt={TAPE_TILTS[index]!}
          />
        ))}
      </View>
    </PageFrame>
  );
}
