import { formatLongDate, messages, routes } from "@miolos/play/i18n";
import type { ArchivePlayChrome } from "@miolos/play/play/types";
import type { ReactElement, ReactNode } from "react";

import {
  PlayScreenChrome,
  type PlayChromeBack,
  type PlayChromeGame,
  type PlayChromeStat,
  type PlayChromeState,
} from "./screen-chrome";

const DAILY_PLAY_BACK: PlayChromeBack = {
  href: routes.home,
  label: messages.play.back,
  ariaLabel: messages.play.backAria,
};

export function DailyPlayChrome({
  game,
  pageModifier,
  date,
  archive,
  elapsedMs,
  extraStat,
  state,
  children,
}: {
  readonly game: PlayChromeGame;
  readonly pageModifier: string;
  readonly date: string;
  readonly archive?: ArchivePlayChrome;
  readonly elapsedMs: number;
  readonly extraStat: PlayChromeStat | null;
  readonly state: PlayChromeState;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <PlayScreenChrome
      game={game}
      pageModifier={pageModifier}
      state={state}
      back={archive?.back ?? DAILY_PLAY_BACK}
      topDate={formatLongDate(date)}
      note={archive?.note ?? null}
      clock={state.kind === "skeleton" ? "blank" : { elapsedMs }}
      extraStat={extraStat}
    >
      {children}
    </PlayScreenChrome>
  );
}
