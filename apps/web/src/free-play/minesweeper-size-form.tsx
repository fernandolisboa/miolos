"use client";

import type { MinesweeperSize } from "@miolos/games/minesweeper";
import { useSizeForm } from "@miolos/play/free-play/use-size-form";
import { minesweeperFreeMessages } from "@miolos/play/minesweeper/free-messages";
import { useId } from "react";

import styles from "./minesweeper-free.module.css";

const copy = minesweeperFreeMessages.custom;

export function MinesweeperSizeForm({
  size,
  onPlay,
}: {
  readonly size: MinesweeperSize;
  readonly onPlay: (size: MinesweeperSize) => void;
}) {
  const id = useId();
  const { fields, submit } = useSizeForm(size, onPlay);

  return (
    <form
      aria-label={copy.label}
      noValidate
      className={styles.sizeForm}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {fields.map(({ key, label, value, min, max, range, set }) => (
        <div key={key} className={styles.sizeField}>
          <label htmlFor={`${id}-${key}`} className={styles.sizeLabel}>
            {label}
          </label>
          <input
            id={`${id}-${key}`}
            className={styles.sizeInput}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            step={1}
            value={value}
            aria-describedby={`${id}-${key}-range`}
            onChange={(event) => {
              set(event.target.value);
            }}
          />
          <span id={`${id}-${key}-range`} className={styles.sizeRange}>
            {range}
          </span>
        </div>
      ))}
      <button type="submit" className={styles.sizePlay}>
        {copy.play}
      </button>
    </form>
  );
}
