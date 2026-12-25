import { messages } from "@miolos/play/i18n";

import { copy } from "../copy";
import type { Failure } from "../platform/network";
import { useAnnouncement } from "../play/use-announcement";
import { alpha, useTheme } from "../theme";
import { Button } from "../ui/button";
import { MessageCard } from "../ui/message-card";

export function FailureCard({
  because,
  onRetry,
}: {
  readonly because: Failure;
  readonly onRetry: () => void;
}) {
  const { palette } = useTheme();
  const { title, body } =
    because === "server"
      ? copy.serverFault
      : { title: copy.offline.title, body: messages.freePlay.offline };
  useAnnouncement(title);

  return (
    <MessageCard
      title={title}
      body={body}
      shadowColor={alpha(palette.ink, 0.14)}
    >
      <Button
        variant="ink"
        label={messages.freePlay.error.retry}
        onPress={onRetry}
      />
    </MessageCard>
  );
}
