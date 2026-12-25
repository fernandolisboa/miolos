import { TERMO_VARIANTS, type TermoVariant } from "@miolos/games/termo";
import { messages } from "@miolos/play/i18n";
import type { ReactNode } from "react";

import { PlayPage } from "../play/play-page";
import { PlayTitle, type OwnedRules } from "../ui/play-title";
import { TERMO_LAYOUT } from "./layout";

const { kicker, play } = messages.games.termo;

export function TermoFrame({
  variant,
  picker,
  rules,
  used,
  children,
}: {
  readonly variant: TermoVariant;
  readonly picker: ReactNode;
  readonly rules: OwnedRules;
  readonly used: number;
  readonly children: ReactNode;
}) {
  const { maxGuesses } = TERMO_VARIANTS[variant];

  return (
    <PlayPage
      kicker={kicker}
      picker={picker}
      progress={play.progressShort(used, maxGuesses)}
      progressLabel={play.progressLong(used, maxGuesses)}
      title={
        TERMO_LAYOUT[variant].titled ? (
          <PlayTitle
            title={play.title}
            rules={rules}
            rulesLabel={messages.play.rulesAria}
            accent="termo"
          />
        ) : null
      }
    >
      {children}
    </PlayPage>
  );
}
