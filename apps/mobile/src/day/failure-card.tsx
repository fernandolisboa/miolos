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
  texts,
}: {
  readonly because: Failure;
  readonly onRetry: () => void;
  readonly texts?: { readonly offline?: string; readonly serverFault: string };
}) {
  const { palette } = useTheme();
  const { title, body } =
    because === "server"
      ? {
          title: copy.serverFault.title,
          body: texts?.serverFault ?? copy.serverFault.body,
        }
      : {
          title: copy.offline.title,
          body: texts?.offline ?? messages.freePlay.offline,
        };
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
