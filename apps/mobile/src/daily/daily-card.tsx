import type { Game } from "@miolos/core";
import { messages, routes } from "@miolos/play/i18n";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";

import { MissingCard } from "../archive/missing-card";
import { PlayPage } from "../play/play-page";
import { useAnnouncement } from "../play/use-announcement";
import { accentTint, useTheme } from "../theme";
import { AccentLink } from "../ui/accent-link";
import { MessageCard } from "../ui/message-card";
import { useDailyPlace } from "./daily-place";

export function DailyCardPage({
  game,
  children,
}: {
  readonly game: Game;
  readonly children: ReactNode;
}) {
  const { back } = useDailyPlace();

  return (
    <PlayPage back={back} kicker={messages.games[game].kicker} title={null}>
      <View style={{ flex: 1, justifyContent: "center" }}>{children}</View>
    </PlayPage>
  );
}

export function DailyUnavailable({ game }: { readonly game: Game }) {
  const { archived } = useDailyPlace();

  return (
    <DailyCardPage game={game}>
      {archived === undefined ? <NotToday game={game} /> : <MissingCard />}
    </DailyCardPage>
  );
}

function NotToday({ game }: { readonly game: Game }) {
  const { palette } = useTheme();
  const { title, body, cta } = messages.games[game].play.unavailable;
  useAnnouncement(title);

  return (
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
  );
}
