import type { Game } from "@miolos/core";
import { messages, routes } from "@miolos/play/i18n";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";

import { copy } from "../copy";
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
  const { back, archived } = useDailyPlace();

  return (
    <PlayPage
      back={back}
      // The back link to an archived day needs the room.
      kicker={archived === undefined ? messages.games[game].kicker : undefined}
      title={null}
    >
      <View style={{ flex: 1, justifyContent: "center" }}>{children}</View>
    </PlayPage>
  );
}

export function DailyUnavailable({ game }: { readonly game: Game }) {
  const { palette } = useTheme();
  const { archived } = useDailyPlace();
  const { title, body, cta, ctaAria, href } =
    archived === undefined
      ? {
          ...messages.games[game].play.unavailable,
          ctaAria: undefined,
          href: routes.home,
        }
      : {
          ...copy.archive.missing,
          cta: messages.archive.backToIndex,
          ctaAria: messages.archive.backToIndexAria,
          href: routes.archive,
        };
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
          accessibilityLabel={ctaAria}
          onPress={() => {
            router.dismissTo(href);
          }}
        />
      </MessageCard>
    </DailyCardPage>
  );
}
