import { copy } from "../copy";
import { useAnnouncement } from "../play/use-announcement";
import { alpha, useTheme } from "../theme";
import { TO_CALENDAR } from "../ui/back-link";
import { MessageCard } from "../ui/message-card";
import { TextLink } from "../ui/text-link";

export function MissingCard() {
  const { palette } = useTheme();
  useAnnouncement(copy.archive.missing.title);

  return (
    <MessageCard
      {...copy.archive.missing}
      shadowColor={alpha(palette.ink, 0.14)}
    >
      <TextLink {...TO_CALENDAR} />
    </MessageCard>
  );
}
