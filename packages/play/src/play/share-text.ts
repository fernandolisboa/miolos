import { TERMO_MAX_GUESSES, type Game } from "@miolos/core";

import { formatElapsed, formatShortDate, messages } from "../i18n";
import {
  isPlayedRecord,
  type PlayRecord,
  type TermoPlayRecord,
} from "./play-record";

export type ShareSubject =
  | TermoPlayRecord
  | {
      readonly game: Exclude<Game, "termo">;
      readonly date: string;
      readonly elapsedMs: number;
      readonly played: boolean;
    };

export function buildShareText(
  subject: ShareSubject,
  options: { readonly url: string },
): string {
  const header = messages.share.header(
    messages.games[subject.game].name,
    formatShortDate(subject.date),
  );

  const lines =
    subject.game === "termo"
      ? [
          header,
          subject.outcome === "won"
            ? messages.share.termoWon(subject.guesses.length, TERMO_MAX_GUESSES)
            : messages.share.termoLost(TERMO_MAX_GUESSES),
          "",

          ...subject.guesses.map((row) =>
            row.tiles.map((tile) => messages.share.tiles[tile]).join(""),
          ),
          "",
          options.url,
        ]
      : [
          header,
          subject.played
            ? messages.share.played
            : formatElapsed(subject.elapsedMs),
          "",
          options.url,
        ];

  return lines.join("\n");
}

export function shareSubject(
  game: Game,
  date: string,
  stored: PlayRecord | undefined,
  stamp: { readonly elapsedMs: number } | undefined,
): ShareSubject | undefined {
  if (stored?.game === "termo") {
    return stored;
  }
  if (stored !== undefined) {
    return {
      game: stored.game,
      date: stored.date,
      elapsedMs: stored.elapsedMs,
      played: isPlayedRecord(stored),
    };
  }
  if (game === "termo" || stamp === undefined) {
    return undefined;
  }
  return { game, date, elapsedMs: stamp.elapsedMs, played: false };
}
