"use client";

import type { Game } from "@miolos/core";
import { archiveCardStatus } from "@miolos/play/archive/card-status";
import { useRecordSnapshot } from "@miolos/play/play/use-record-snapshot";
import Link from "next/link";

import { spokenName } from "../../src/components/spoken-name";
import { accentVars } from "../../src/play/accent";
import styles from "./arquivo.module.css";

interface ArchiveDayCardProps {
  readonly game: Game;
  readonly date: string;
  readonly index: number;
  readonly name: string;
  readonly kicker: string;
  readonly href: string;
  readonly cardAria: string;
  readonly cardAriaDone: string;
  readonly cardAriaPlayed: string;
  readonly done: string;
  readonly played: string;
}

export function ArchiveDayCard({
  game,
  date,
  index,
  name,
  kicker,
  href,
  cardAria,
  cardAriaDone,
  cardAriaPlayed,
  done,
  played,
}: ArchiveDayCardProps) {
  const snapshot = useRecordSnapshot(game, date);

  const status = snapshot.hydrated
    ? archiveCardStatus(snapshot.record)
    : "pending";

  const chip =
    status === "completed" ? done : status === "played" ? played : undefined;
  const sentence =
    status === "completed"
      ? cardAriaDone
      : status === "played"
        ? cardAriaPlayed
        : cardAria;

  return (
    <Link
      className={`${styles.card} ${
        index % 2 === 0 ? styles.cardOdd : styles.cardEven
      }`}
      style={accentVars(game)}
      href={href}
      prefetch={false}
      aria-label={spokenName([kicker, chip, name], sentence)}
    >
      <span aria-hidden className={styles.tape} />
      <div className={styles.cardTop}>
        <p className={styles.cardKicker}>{kicker}</p>{" "}
        {chip !== undefined && <span className={styles.doneChip}>{chip}</span>}
      </div>{" "}
      <p className={styles.cardTitle}>{name}</p>
    </Link>
  );
}
