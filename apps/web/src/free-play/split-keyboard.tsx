"use client";

import type { KeyboardState, TileState } from "@miolos/games/termo";
import {
  splitKey,
  type KeyMark,
} from "@miolos/play/free-play/use-termo-variant";
import { messages } from "@miolos/play/i18n";
import { TERMO_KEY_ROWS } from "@miolos/play/termo/key-rows";

import { LetterKeyboard } from "../play/letter-keyboard";
import {
  activateKey,
  ariaFor,
  labelFor,
  type KeyHandlers,
} from "../termo/keyboard";
import board from "../termo/termo-board.module.css";
import styles from "./termo-variants.module.css";

const SEGMENT_CLASS = {
  correct: styles.segmentCorrect,
  present: styles.segmentPresent,
  absent: styles.segmentAbsent,
} satisfies Record<TileState, string | undefined>;

export function SplitKeyboard({
  states,
  ...handlers
}: KeyHandlers & { readonly states: readonly (KeyboardState | null)[] }) {
  const rows = TERMO_KEY_ROWS.map((row) => ({
    keys: row.map(({ id, column, span }) => {
      const command = id === "enter" || id === "erase";
      const { marks, struck } = splitKey(id, states);
      return {
        id,
        column,
        span,
        label:
          command || struck ? labelFor(id) : <Segments id={id} marks={marks} />,
        ariaLabel: command
          ? ariaFor(id, {})
          : messages.freePlay.variant.letterAria(id, marks),
        className: `${board.key} ${styles.splitKey}${struck ? ` ${board.keyAbsent}` : ""}`,
        onActivate: () => {
          activateKey(id, handlers);
        },
      };
    }),
  }));

  return (
    <LetterKeyboard
      rows={rows}
      groupClassName={board.keyboard ?? ""}
      groupLabel={messages.games.termo.play.keyboard.label}
    />
  );
}

function Segments({
  id,
  marks,
}: {
  readonly id: string;
  readonly marks: readonly KeyMark[];
}) {
  return (
    <>
      <span aria-hidden className={styles.segments}>
        {marks.map((mark, index) => (
          <span
            key={index}
            className={mark == null ? undefined : SEGMENT_CLASS[mark]}
          />
        ))}
      </span>
      <span className={styles.glyph}>{id}</span>
    </>
  );
}
