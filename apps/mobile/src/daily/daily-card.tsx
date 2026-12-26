import type { Game } from "@miolos/core";
import { messages, routes } from "@miolos/play/i18n";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";

import { PlayPage } from "../play/play-page";
import { useAnnouncement } from "../play/use-announcement";
import { accentTint, useTheme } from "../theme";
import { AccentLink } from "../ui/accent-link";
import { TO_HOJE } from "../ui/back-link";
import { MessageCard } from "../ui/message-card";

export function DailyCardPage({
  game,
  children,
}: {
  readonly game: Game;
  readonly children: ReactNode;
}) {
  return (
    <PlayPage back={TO_HOJE} kicker={messages.games[game].kicker} title={null}>
      <View style={{ flex: 1, justifyContent: "center" }}>{children}</View>
    </PlayPage>
  );
}

export function DailyUnavailable({ game }: { readonly game: Game }) {
  const { palette } = useTheme();
  const { title, body, cta } = messages.games[game].play.unavailable;
  useAnnouncement(title);

  return (
    <DailyCardPage game={game}>
      <MessageCard
        title={title}
        body={body}
        shadowColor={accentTint(palette, game, 0.22)}
      >
        <AccentLink
          accent={game}
          label={cta}
          onPress={() => {
            router.dismissTo(routes.home);
          }}
        />
      </MessageCard>
    </DailyCardPage>
  );
}
