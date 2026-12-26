import { messages } from "@miolos/play/i18n";

import { copy } from "../copy";
import type { Failure } from "../platform/network";
import { useAnnouncement } from "../play/use-announcement";
import { alpha, useTheme } from "../theme";
import { Button } from "../ui/button";
import { MessageCard } from "../ui/message-card";

export function FailureCard({
  because,
  serverBody,
  onRetry,
}: {
  readonly because: Failure;
  readonly serverBody?: string;
  readonly onRetry: () => void;
}) {
  const { palette } = useTheme();
  const { title, body } =
    because === "server"
      ? {
          title: copy.serverFault.title,
          body: serverBody ?? copy.serverFault.body,
        }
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
