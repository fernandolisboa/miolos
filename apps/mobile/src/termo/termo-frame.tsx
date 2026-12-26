import { TERMO_VARIANTS, type TermoVariant } from "@miolos/games/termo";
import { messages } from "@miolos/play/i18n";
import type { ReactNode } from "react";

import { PlayPage } from "../play/play-page";
import type { BackTarget } from "../ui/back-link";
import { PlayTitle, type OwnedRules } from "../ui/play-title";
import { TERMO_LAYOUT } from "./layout";

const { kicker, play } = messages.games.termo;

export function TermoFrame({
  variant,
  back,
  picker,
  rules,
  underTitle,
  used,
  children,
}: {
  readonly variant: TermoVariant;
  readonly back?: BackTarget;
  readonly picker?: ReactNode;
  readonly rules?: OwnedRules | undefined;
  readonly underTitle?: ReactNode;
  readonly used: number | null;
  readonly children: ReactNode;
}) {
  const { maxGuesses } = TERMO_VARIANTS[variant];

  return (
    <PlayPage
      back={back}
      kicker={underTitle === undefined ? kicker : undefined}
      underTitle={underTitle}
      picker={picker}
      {...(used === null
        ? null
        : {
            progress: play.progressShort(used, maxGuesses),
            progressLabel: play.progressLong(used, maxGuesses),
          })}
      title={
        TERMO_LAYOUT[variant].titled ? (
          <PlayTitle
            title={play.title}
            rules={rules ?? play.rules}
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
