import { calendarDateString, type Game } from "@miolos/core";
import {
  archiveDayRoute,
  formatLongDate,
  messages,
  routes,
} from "@miolos/play/i18n";
import { createContext, use, useMemo, useState, type ReactNode } from "react";

import { PlayNote } from "../play/play-note";
import { TO_HOJE, type BackTarget } from "../ui/back-link";
import type { OwnedRules } from "../ui/play-title";
import { RulesSheet } from "../ui/rules-sheet";

export interface DailyPlace {
  readonly rules: OwnedRules | undefined;
  readonly back: BackTarget;
  readonly note: ReactNode;
  readonly archived: string | undefined;
}

const Place = createContext<DailyPlace>({
  rules: undefined,
  back: TO_HOJE,
  note: undefined,
  archived: undefined,
});

export const useDailyPlace = () => use(Place);

export function HeldPlace({
  game,
  date,
  text = messages.games[game].play.rules,
  children,
}: {
  readonly game: Game;
  readonly date: string | undefined;
  readonly text?: string | undefined;
  readonly children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const place = useMemo(
    () => ({
      rules: {
        open,
        onOpen: () => {
          setOpen(true);
        },
      },
      back: date === undefined ? TO_HOJE : backTo(date),
      note: date === undefined ? undefined : <PlayNote game={game} />,
      archived: date,
    }),
    [open, date, game],
  );

  return (
    <>
      <Place value={place}>{children}</Place>
      <RulesSheet
        visible={open}
        text={text}
        accent={game}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}

// The date comes from the address, so it may be no date at all.
function backTo(date: string): BackTarget {
  const { backToDay, backToDayAria, backToIndex, backToIndexAria } =
    messages.archive;
  if (!calendarDateString.safeParse(date).success) {
    return {
      href: routes.archive,
      label: backToIndex,
      accessibilityLabel: backToIndexAria,
    };
  }
  const longDate = formatLongDate(date);
  return {
    href: archiveDayRoute(date),
    label: backToDay(longDate),
    accessibilityLabel: backToDayAria(longDate),
  };
}
