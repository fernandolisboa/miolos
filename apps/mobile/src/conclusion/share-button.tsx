import type { Game } from "@miolos/core";
import { archiveGameRoute, messages } from "@miolos/play/i18n";
import { BLANK_VALUE } from "@miolos/play/play/blank-value";
import type { PlayRecord } from "@miolos/play/play/play-record";
import { buildShareText, shareSubject } from "@miolos/play/play/share-text";
import { spacing } from "@miolos/ui/tokens";
import { useEffect, useState } from "react";
import { Share, Text, View } from "react-native";

import { copy } from "../copy";
import { useAnnouncement } from "../play/use-announcement";
import { useTheme } from "../theme";
import { Button } from "../ui/button";
import { type } from "../ui/type";

// see ADR-0192
const SITE_ORIGIN = "https://miolos.app";
const FAILED_MS = 5_000;

export function ShareButton({
  game,
  date,
  stored,
  stamp,
}: {
  readonly game: Game;
  readonly date: string;
  readonly stored: PlayRecord | undefined;
  readonly stamp: { readonly elapsedMs: number } | undefined;
}) {
  const { palette } = useTheme();
  const [failed, setFailed] = useState(false);
  useAnnouncement(failed ? copy.share.failed : null);

  useEffect(() => {
    if (!failed) {
      return;
    }
    const timer = setTimeout(() => {
      setFailed(false);
    }, FAILED_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [failed]);

  const subject = shareSubject(game, date, stored, stamp);
  if (subject === undefined) {
    return null;
  }

  return (
    <View style={{ gap: spacing[2] }}>
      <Button
        variant="paper"
        label={messages.share.label}
        onPress={() => {
          setFailed(false);
          // `message` alone: with a `url` too, iOS hands over two items.
          void Share.share({
            message: buildShareText(subject, {
              url: `${SITE_ORIGIN}${archiveGameRoute(date, game)}`,
            }),
          }).catch(() => {
            setFailed(true);
          });
        }}
      />
      <Text style={[type.body, { minHeight: 21, color: palette.ink2 }]}>
        {failed ? copy.share.failed : BLANK_VALUE}
      </Text>
    </View>
  );
}
