import type { Game } from "@miolos/core";
import { messages } from "@miolos/play/i18n";

import { accentTint, useTheme } from "../theme";
import { Button } from "../ui/button";
import { MessageCard } from "../ui/message-card";

export function FreePlayErrorCard({
  game,
  onRetry,
}: {
  readonly game: Game;
  readonly onRetry: () => void;
}) {
  const { palette } = useTheme();
  const { title, body, retry } = messages.freePlay.error;

  return (
    <MessageCard
      title={title}
      body={body}
      shadowColor={accentTint(palette, game, 0.22)}
    >
      <Button variant="accent" accent={game} label={retry} onPress={onRetry} />
    </MessageCard>
  );
}
