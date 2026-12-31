import type { Game } from "@miolos/core";
import { archiveGameRoute, messages } from "@miolos/play/i18n";
import { BLANK_VALUE } from "@miolos/play/play/blank-value";
import type { PlayRecord } from "@miolos/play/play/play-record";
import { buildShareText, shareSubject } from "@miolos/play/play/share-text";
import { spacing } from "@miolos/ui/tokens";
import { useEffect, useState } from "react";
import { Share, View } from "react-native";

import { copy } from "../copy";
import { useAnnouncement } from "../play/use-announcement";
import { useTheme } from "../theme";
import { Button } from "../ui/button";
import { type } from "../ui/type";
import { Text, useTextFit } from "../ui/text";

// see ADR-0192
const SITE_ORIGIN = "https://miolos.app";
const FAILED_MS = 5_000;
// The paper Button's least height, and its padding and border.
const BUTTON_MIN = 52;
const BUTTON_AROUND = 2 * (14 + 1);

export function useShareRoom() {
  const { scale } = useTextFit();
  const button = Math.max(
    BUTTON_MIN,
    BUTTON_AROUND + type.button.lineHeight * scale,
  );
  return button + spacing[2] + type.body.lineHeight * scale;
}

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
          void Share.share({
            message: buildShareText(subject, {
              url: `${SITE_ORIGIN}${archiveGameRoute(date, game)}`,
            }),
          }).catch(() => {
            setFailed(true);
          });
        }}
      />
      <Text
        style={[
          type.body,
          { minHeight: type.body.lineHeight, color: palette.ink2 },
        ]}
      >
        {failed ? copy.share.failed : BLANK_VALUE}
      </Text>
    </View>
  );
}
