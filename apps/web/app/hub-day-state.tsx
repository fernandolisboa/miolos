"use client";

import { dayMarkOf, type Game } from "@miolos/core";
import {
  doneView,
  termoDoneView,
  type DoneView,
} from "@miolos/play/hub/done-summary";
import { messages, playRoutes } from "@miolos/play/i18n";
import { DAY_GAMES } from "@miolos/play/play/day-games";
import {
  completedGames,
  useDayState,
  type DayEntry,
} from "@miolos/play/play/day-state";
import { BLANK_VALUE } from "@miolos/play/play/blank-value";
import { useStats } from "@miolos/play/stats/use-stats";
import Link from "next/link";
import type { ReactNode } from "react";

import { OpeningMark } from "../src/hub/opening";
import { useTucked } from "../src/hub/use-tucked";
import styles from "./page.module.css";

const LINEUP: ReadonlySet<Game> = new Set(DAY_GAMES);

export function HubProgress({ date }: { readonly date: string }) {
  const won = completedGames(useDayState(date));
  const mark = dayMarkOf(won, LINEUP);
  return (
    <p className={`${styles.metaLine} tabular-nums`}>
      {messages.hoje.completedOfTotal(won.size, DAY_GAMES.length)}
      {mark !== undefined && (
        <span className={styles.dayMark} data-mark={mark}>
          {messages.dayMark[mark]}
        </span>
      )}
    </p>
  );
}

function DoneSummary({
  game,
  date,
  entry,
  children,
}: {
  readonly game: Game;
  readonly date: string;
  readonly entry: DayEntry;
  readonly children: (view: DoneView) => ReactNode;
}) {
  return game === "termo" && entry.status === "completed" ? (
    <TermoSummary date={date}>{children}</TermoSummary>
  ) : (
    children(doneView(game, entry))
  );
}

function TermoSummary({
  date,
  children,
}: {
  readonly date: string;
  readonly children: (view: DoneView) => ReactNode;
}) {
  return children(termoDoneView(useStats(), date));
}

export function HubCardAction({
  game,
  date,
}: {
  readonly game: Game;
  readonly date: string;
}) {
  return useTucked(game) ? (
    <PlayLink game={game} />
  ) : (
    <CardStamp game={game} date={date} />
  );
}

function CardStamp({
  game,
  date,
}: {
  readonly game: Game;
  readonly date: string;
}) {
  const entry = useDayState(date)[game];
  if (entry.status === "pending") {
    return <PlayLink game={game} />;
  }

  return (
    <DoneSummary game={game} date={date} entry={entry}>
      {(view) => (
        <Link
          className={styles.done}
          href={playRoutes[game]}
          aria-label={nameOf([view.chip, view.result], view.label)}
        >
          <span aria-hidden className={styles.doneChip}>
            {view.chip}
          </span>{" "}
          {view.result !== undefined && <DoneResult result={view.result} />}
          <OpeningMark />
        </Link>
      )}
    </DoneSummary>
  );
}

// The words on the stamp first, so voice control can say them.
function nameOf(
  words: readonly (string | undefined)[],
  sentence: string,
): string {
  const visible = words.filter(
    (word) => word !== undefined && word !== BLANK_VALUE,
  );
  return `${visible.join(" ")}, ${sentence}`;
}

function DoneResult({ result }: { readonly result: string | undefined }) {
  const loading = result === BLANK_VALUE;
  return (
    <span
      aria-hidden
      className={`${styles.doneResult} tabular-nums`}
      data-text={loading ? result : undefined}
    >
      {loading ? null : result}
    </span>
  );
}

export function DoneRow({
  game,
  date,
}: {
  readonly game: Game;
  readonly date: string;
}) {
  return useTucked(game) ? (
    <DoneRowBody game={game} date={date} />
  ) : (
    <DoneRowLink game={game} view={undefined} />
  );
}

function DoneRowBody({
  game,
  date,
}: {
  readonly game: Game;
  readonly date: string;
}) {
  const entry = useDayState(date)[game];
  if (entry.status === "pending") {
    return <DoneRowLink game={game} view={undefined} />;
  }
  return (
    <DoneSummary game={game} date={date} entry={entry}>
      {(view) => <DoneRowLink game={game} view={view} />}
    </DoneSummary>
  );
}

function DoneRowLink({
  game,
  view,
}: {
  readonly game: Game;
  readonly view: DoneView | undefined;
}) {
  return (
    <Link
      className={styles.doneRow}
      href={playRoutes[game]}
      aria-label={
        view === undefined
          ? messages.games[game].name
          : nameOf(
              [messages.games[game].name, view.result, view.chip],
              view.label,
            )
      }
    >
      <span aria-hidden className={styles.doneSwatch} />
      <span aria-hidden className={styles.doneName}>
        {messages.games[game].name}
      </span>{" "}
      <DoneResult result={view?.result} />{" "}
      {view !== undefined && (
        <span aria-hidden className={styles.doneChip}>
          {view.chip}
        </span>
      )}
      <OpeningMark />
    </Link>
  );
}

function PlayLink({ game }: { readonly game: Game }) {
  return (
    <Link className={styles.cta} href={playRoutes[game]}>
      <span className={styles.ctaLong}>{messages.hoje.playCta}</span>
      <span className={styles.ctaShort}>{messages.hoje.playCtaShort}</span>
      <OpeningMark />
    </Link>
  );
}
